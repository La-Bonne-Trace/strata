#!/usr/bin/env python3
"""Vérification hebdomadaire de La Bonne Trace.

Lit robot/verif/checklist.yaml, exécute chaque point avec Playwright contre le site en ligne,
écrit un rapport markdown (OK / échec / avertissement / sauté) avec captures des échecs,
et sort en erreur (code 1) s'il y a au moins un échec de gravité « grave ».

Un échec dû au réseau (serveur externe injoignable pendant le test) est classé en avertissement.

Usage :
  python3 robot/verif/verifier.py [--url https://labonnetrace.fr] [--sortie robot/verif/sortie]
Variables d'environnement facultatives : VERIF_URL, GITHUB_TOKEN, GITHUB_REPOSITORY.
"""
import argparse
import datetime as dt
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

import yaml
from playwright.sync_api import sync_playwright, TimeoutError as PWTimeout

ICI = Path(__file__).resolve().parent
DEFAUT_URL = "https://labonnetrace.fr"
REPLIS = ["https://la-bonne-trace.github.io/strata/", "https://leordt.github.io/strata/"]
ECRANS = {"ordinateur": {"viewport": {"width": 1280, "height": 900}},
          "mobile": {"viewport": {"width": 390, "height": 844}, "is_mobile": True, "has_touch": True, "device_scale_factor": 2}}
LOCALES = {"fr": "fr-FR", "en": "en-GB", "de": "de-DE"}
UA = "LaBonneTrace-verification/1.0 (+https://labonnetrace.fr)"


class Resultat:
    def __init__(self, point, statut, detail="", capture=None):
        self.point, self.statut, self.detail, self.capture = point, statut, detail, capture


def http_ok(url, timeout=20):
    """(ok, détail, réseau_en_cause)"""
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status < 400, f"HTTP {r.status}", False
    except urllib.error.HTTPError as e:
        # 403/429 : souvent une protection anti-robot, pas un lien cassé
        return False, f"HTTP {e.code}", e.code in (403, 429, 503)
    except Exception as e:  # DNS, délai, connexion refusée
        return False, f"injoignable ({type(e).__name__})", True


def choisir_url(url):
    for u in [url] + [r for r in REPLIS if r.rstrip("/") != url.rstrip("/")]:
        ok, _, _ = http_ok(u.rstrip("/") + "/index.html")
        if ok:
            return u.rstrip("/") + "/"
    return url.rstrip("/") + "/"


def lire_json(base, fichier):
    req = urllib.request.Request(base + fichier + "?t=" + str(int(dt.datetime.now().timestamp())), headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def age_heures(valeur):
    """valeur 'AAAA-MM-JJTHH:MM' (heure de Paris, sans fuseau) ; tolérance de 2 h sur le fuseau."""
    s = str(valeur)[:16]
    t = dt.datetime.strptime(s, "%Y-%m-%dT%H:%M")
    return (dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) - t).total_seconds() / 3600 - 1  # Paris = UTC+1 en hiver


def en_saison(cfg):
    return dt.date.today().month in cfg.get("saison", [])


class Verificateur:
    def __init__(self, base, sortie, cfg):
        self.base, self.sortie, self.cfg = base, sortie, cfg
        self.hote = re.sub(r"^https?://", "", base).split("/")[0]
        self.res = []

    # --- navigateur -------------------------------------------------------
    def ouvrir(self, browser, point):
        ecran = point.get("ecran", "ordinateur")
        langue = point.get("langue", "fr")
        ctx = browser.new_context(locale=LOCALES.get(langue, "fr-FR"), user_agent=None, **ECRANS[ecran])
        if point.get("mode") in ("simple", "avance"):
            ctx.add_init_script(f"try{{localStorage.setItem('lbt-mode','{point['mode']}')}}catch(e){{}}")
        page = ctx.new_page()
        etat = {"erreurs": [], "reseau": []}
        page.on("pageerror", lambda e: etat["erreurs"].append(str(e)[:200]))
        page.on("requestfailed", lambda r: (self.hote not in r.url) and etat["reseau"].append(r.url.split("?")[0][:120]))
        return ctx, page, etat

    def capture(self, page, point):
        try:
            p = self.sortie / f"echec-{point['id']}.png"
            page.screenshot(path=str(p), full_page=False)
            return p.name
        except Exception:
            return None

    def page_point(self, browser, point, action):
        ctx, page, etat = self.ouvrir(browser, point)
        try:
            page.goto(self.base + point["page"], wait_until="load", timeout=45000)
            page.wait_for_timeout(point.get("attente_ms", 2500))
            ok, detail = action(page)
            if ok and etat["erreurs"]:
                ok, detail = False, "erreur JavaScript : " + etat["erreurs"][0]
            if ok is None:
                return Resultat(point, "sauté", detail)
            if ok:
                return Resultat(point, "ok", detail)
            cap = self.capture(page, point)
            if etat["reseau"]:
                return Resultat(point, "avertissement", detail + " — réseau en cause : " + ", ".join(sorted(set(etat["reseau"]))[:3]), cap)
            return Resultat(point, "échec", detail, cap)
        except PWTimeout as e:
            cap = self.capture(page, point)
            st = "avertissement" if etat["reseau"] else "échec"
            return Resultat(point, st, "délai dépassé : " + str(e).split("\n")[0][:160] + (" — réseau en cause" if etat["reseau"] else ""), cap)
        except Exception as e:
            cap = self.capture(page, point)
            return Resultat(point, "échec", f"{type(e).__name__} : {str(e)[:160]}", cap)
        finally:
            ctx.close()

    # --- types de points --------------------------------------------------
    def t_chargement(self, browser, p):
        def a(page):
            if p.get("attendre"):
                page.wait_for_selector(p["attendre"], timeout=15000)
            return True, "page chargée"
        return self.page_point(browser, p, a)

    def t_element(self, browser, p):
        def a(page):
            loc = page.locator(p["selecteur"])
            if loc.count() == 0:
                if p.get("optionnel"):
                    return None, "pas encore publié (élément absent)"
                return False, f"élément {p['selecteur']} absent"
            txt = loc.first.inner_text(timeout=5000)
            if p.get("texte") and not re.search(p["texte"], txt, re.I):
                return False, f"texte attendu /{p['texte']}/ non trouvé dans « {txt[:100]} »"
            if p.get("texte_interdit") and re.search(p["texte_interdit"], txt, re.I):
                return False, f"texte « {txt[:100]} »"
            if p.get("langue") and page.evaluate("document.documentElement.lang") != p["langue"]:
                return False, "langue de la page : " + page.evaluate("document.documentElement.lang")
            return True, txt[:80].replace("\n", " ")
        return self.page_point(browser, p, a)

    def t_etapes(self, browser, p):
        def a(page):
            delai = p.get("delai_ms", 15000)
            for e in p["etapes"]:
                if "clic" in e:
                    page.locator(e["clic"]).first.click(timeout=delai)
                elif "clic_si_present" in e:
                    loc = page.locator(e["clic_si_present"])
                    if loc.count() and loc.first.is_visible() and loc.first.is_enabled():
                        loc.first.click(timeout=5000)
                elif "attendre" in e:
                    page.wait_for_selector(e["attendre"], state="visible", timeout=delai)
                elif "texte" in e:
                    sel, rx = e["texte"]
                    page.wait_for_function("([s,r])=>{const el=document.querySelector(s);return el&&new RegExp(r).test(el.innerText)}", arg=[sel, rx], timeout=delai)
                elif "remplir" in e:
                    sel, val = e["remplir"]
                    page.locator(sel).first.fill(val, timeout=delai)
                elif "choisir" in e:
                    sel, val = e["choisir"]
                    page.locator(sel).first.select_option(val, timeout=delai)
                elif "visible" in e:
                    if not page.locator(e["visible"]).first.is_visible():
                        return False, f"{e['visible']} devrait être visible"
                elif "cache" in e:
                    loc = page.locator(e["cache"])
                    if loc.count() and loc.first.is_visible():
                        return False, f"{e['cache']} devrait être masqué"
                elif "attendre_fin" in e:
                    # Attend qu'un texte d'état ne finisse plus par « … » (calcul en cours), puis lit les erreurs.
                    sel = e["attendre_fin"]
                    page.wait_for_function("s=>{const el=document.querySelector(s);return el&&!/…\\s*$/.test(el.innerText)&&!document.querySelector('#tload:not([hidden])')}", arg=sel, timeout=delai)
                elif "pas_erreur" in e:
                    loc = page.locator(e["pas_erreur"])
                    if loc.count() and loc.first.is_visible():
                        return False, "message d'erreur affiché : " + loc.first.inner_text()[:220]
                elif "compte" in e:
                    sel, n = e["compte"]
                    c = page.locator(sel).count()
                    if c < n:
                        return False, f"{sel} : {c} trouvé(s), {n} attendu(s)"
            return True, f"{len(p['etapes'])} étape(s) passée(s)"
        return self.page_point(browser, p, a)

    def t_hors_ligne(self, browser, p):
        ctx, page, etat = self.ouvrir(browser, p)
        try:
            page.goto(self.base + p["page"], wait_until="load", timeout=45000)
            try:
                page.evaluate("navigator.serviceWorker && navigator.serviceWorker.ready.then(()=>true)")
            except Exception:
                pass
            page.wait_for_timeout(4000)
            ctx.set_offline(True)
            try:
                page.reload(wait_until="load", timeout=20000)
                page.wait_for_timeout(1500)
                ok = page.locator("#map").count() > 0 and len(page.title()) > 3
            except Exception:
                ok = False
            ctx.set_offline(False)
            if ok:
                return Resultat(p, "ok", "page servie sans réseau")
            cap = self.capture(page, p)
            return Resultat(p, "échec", "la page ne s'ouvre pas hors ligne (service worker ?)", cap)
        except Exception as e:
            return Resultat(p, "échec", f"{type(e).__name__} : {str(e)[:160]}")
        finally:
            ctx.close()

    def t_mots_interdits(self, browser, p):
        trouves, erreurs_reseau = [], []
        negs = [n.lower() for n in p.get("negations", [])]
        for chemin in p["pages"]:
            q = dict(p, page=chemin, langue=("en" if "lang=en" in chemin else "de" if "lang=de" in chemin else "fr"))
            ctx, page, etat = self.ouvrir(browser, q)
            try:
                page.goto(self.base + chemin, wait_until="load", timeout=45000)
                page.wait_for_timeout(2500)
                texte = page.evaluate("document.body.innerText")
            except Exception as e:
                erreurs_reseau.append(chemin)
                continue
            finally:
                ctx.close()
            for phrase in re.split(r"(?<=[.!?…])\s+|\n+", texte):
                bas = phrase.lower()
                for m in p.get("toujours_interdit", []):
                    if re.search(r"\b" + re.escape(m) + r"\b", bas):
                        trouves.append(f"{chemin} : « {phrase.strip()[:140]} »")
                for m in p.get("interdit_sauf_negation", []):
                    if re.search(r"(?<![\w-])" + re.escape(m) + r"(?![\w-])", bas) and not any(n in bas for n in negs):
                        trouves.append(f"{chemin} : « {phrase.strip()[:140]} »")
        if trouves:
            return Resultat(p, "échec", f"{len(trouves)} phrase(s) :\n" + "\n".join("  - " + t for t in trouves[:15]))
        if erreurs_reseau:
            return Resultat(p, "avertissement", "pages non lues : " + ", ".join(erreurs_reseau))
        return Resultat(p, "ok", f"{len(p['pages'])} pages relues")

    def t_fraicheur(self, browser, p):
        try:
            d = lire_json(self.base, p["fichier"])
        except Exception as e:
            return Resultat(p, "échec", f"{p['fichier']} illisible : {type(e).__name__}")
        v = d.get(p["champ"])
        if not v:
            return Resultat(p, "échec", f"champ « {p['champ']} » absent")
        try:
            h = age_heures(v)
        except Exception:
            return Resultat(p, "échec", f"date illisible : {v}")
        if h <= p.get("max_heures", 26):
            return Resultat(p, "ok", f"{v} (il y a {h:.0f} h)")
        if not en_saison(self.cfg):
            return Resultat(p, "avertissement", f"{v} (il y a {h:.0f} h), hors saison")
        return Resultat(p, "échec", f"{v} : il y a {h:.0f} h (maximum {p.get('max_heures', 26)} h)")

    def t_lien(self, browser, p):
        ok, det, reseau = http_ok(p["url"])
        if ok:
            return Resultat(p, "ok", det)
        return Resultat(p, "avertissement" if reseau else "échec", f"{p['url']} : {det}")

    def t_github_actions(self, browser, p):
        tok, repo = os.environ.get("GITHUB_TOKEN"), os.environ.get("GITHUB_REPOSITORY")
        if not tok or not repo:
            return Resultat(p, "sauté", "non vérifiable ici (pas de GITHUB_TOKEN ni GITHUB_REPOSITORY)")
        req = urllib.request.Request(f"https://api.github.com/repos/{repo}/actions/runs?per_page=50",
                                     headers={"Authorization": f"Bearer {tok}", "Accept": "application/vnd.github+json", "User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                runs = json.loads(r.read().decode())["workflow_runs"]
        except Exception as e:
            return Resultat(p, "avertissement", f"API GitHub injoignable : {type(e).__name__}")
        runs = [r for r in runs if r.get("name") == p["workflow"] and r.get("status") == "completed"]
        if not runs:
            return Resultat(p, "échec", f"aucun passage terminé du workflow « {p['workflow']} »")
        r = runs[0]
        quand = dt.datetime.strptime(r["updated_at"], "%Y-%m-%dT%H:%M:%SZ")
        h = (dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) - quand).total_seconds() / 3600
        if r.get("conclusion") != "success":
            return Resultat(p, "échec", f"dernier passage : {r.get('conclusion')} il y a {h:.0f} h — {r.get('html_url')}")
        if h > p.get("max_heures", 26) and en_saison(self.cfg):
            return Resultat(p, "échec", f"dernier passage réussi il y a {h:.0f} h")
        return Resultat(p, "ok", f"réussi il y a {h:.0f} h")

    def t_statique(self, browser, p):
        """Contrôles sur les fichiers du dépôt (pas le site en ligne) : casse, syntaxe JS, liens internes, cache hors ligne."""
        import re as _re, shutil, subprocess
        racine = ICI.parent.parent
        pb = []
        ignores = {".git", "node_modules", "__pycache__"}
        fichiers = [f for f in racine.rglob("*") if not (set(f.relative_to(racine).parts) & ignores)]
        vus = {}
        for f in fichiers:
            k = str(f.relative_to(racine)).lower()
            if k in vus and vus[k] != f:
                pb.append(f"collision de casse : {vus[k].relative_to(racine)} / {f.relative_to(racine)}")
            vus[k] = f
        if shutil.which("node"):
            for js in sorted(list((racine / "assets").glob("*.js")) + [racine / "sw.js"]):
                r = subprocess.run(["node", "--check", str(js)], capture_output=True, text=True)
                if r.returncode:
                    pb.append(f"JavaScript invalide : {js.name} ({r.stderr.strip().splitlines()[-1][:120] if r.stderr.strip() else ''})")
        noms = {str(f.relative_to(racine)) for f in fichiers if f.is_file()}
        for html in racine.glob("*.html"):
            for h in _re.findall(r'href="([a-z0-9_-]+\.html)(?:[?#][^"]*)?"', html.read_text(encoding="utf-8")):
                if h not in noms:
                    pb.append(f"lien mort : {html.name} → {h}")
        sw = (racine / "sw.js").read_text(encoding="utf-8")
        m = _re.search(r"SHELL\s*=\s*\[(.*?)\];", sw, _re.S)
        for u in _re.findall(r'"([^"]+)"', m.group(1) if m else ""):
            if u not in ("./",) and u not in noms and u not in ("data.json",):
                pb.append(f"sw.js : fichier absent du dépôt : {u}")
        if pb:
            return Resultat(p, "échec", f"{len(pb)} problème(s) : " + " ; ".join(sorted(set(pb))[:12]))
        return Resultat(p, "ok", f"{len(fichiers)} fichiers contrôlés")

    # --- boucle -------------------------------------------------------------
    def lancer(self, filtre=None):
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            for point in self.cfg["points"]:
                if filtre and point["id"] not in filtre:
                    continue
                f = getattr(self, "t_" + point["type"], None)
                r = f(browser, point) if f else Resultat(point, "échec", f"type inconnu : {point['type']}")
                self.res.append(r)
                print(f"[{r.statut:13}] {point['id']}: {r.detail.splitlines()[0] if r.detail else ''}", flush=True)
            browser.close()
        return self.res

    def rapport(self):
        n = {s: sum(1 for r in self.res if r.statut == s) for s in ("ok", "échec", "avertissement", "sauté")}
        graves = [r for r in self.res if r.statut == "échec" and r.point.get("gravite") == "grave"]
        L = [f"# Vérification hebdomadaire — {dt.date.today().isoformat()}", "",
             f"Site vérifié : {self.base}", "",
             f"**{n['ok']} OK · {n['échec']} échec(s) dont {len(graves)} grave(s) · {n['avertissement']} avertissement(s) · {n['sauté']} sauté(s)**", ""]
        ordre = {"échec": 0, "avertissement": 1, "sauté": 2, "ok": 3}
        grav = {"grave": 0, "moyen": 1, "mineur": 2}
        L += ["| État | Gravité | Point | Détail |", "| --- | --- | --- | --- |"]
        for r in sorted(self.res, key=lambda r: (ordre[r.statut], grav.get(r.point.get("gravite"), 3))):
            ic = {"ok": "✅ OK", "échec": "❌ Échec", "avertissement": "⚠️ Avertissement", "sauté": "⏭ Sauté"}[r.statut]
            det = (r.detail or "").splitlines()[0].replace("|", "/")[:160]
            if r.capture:
                det += f" (capture : {r.capture})"
            L.append(f"| {ic} | {r.point.get('gravite', '')} | {r.point['titre']} (`{r.point['id']}`) | {det} |")
        longs = [r for r in self.res if r.detail and "\n" in r.detail]
        for r in longs:
            L += ["", f"### {r.point['id']}", "", r.detail]
        L += ["", "Un avertissement « réseau en cause » signale un service externe injoignable pendant le test, pas forcément un bug du site.",
              "Check-list : robot/verif/checklist.yaml. Pour l'enrichir : docs/verification.md."]
        (self.sortie / "rapport.md").write_text("\n".join(L) + "\n", encoding="utf-8")
        (self.sortie / "resume.json").write_text(json.dumps({"ok": n["ok"], "echecs": n["échec"], "graves": len(graves),
                                                              "avertissements": n["avertissement"], "sautes": n["sauté"],
                                                              "problemes": n["échec"] + n["avertissement"]}), encoding="utf-8")
        return graves


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--url", default=os.environ.get("VERIF_URL", DEFAUT_URL))
    ap.add_argument("--sans-repli", action="store_true", help="ne pas essayer les adresses de repli")
    ap.add_argument("--checklist", default=str(ICI / "checklist.yaml"))
    ap.add_argument("--sortie", default=str(ICI / "sortie"))
    ap.add_argument("--points", help="ids séparés par des virgules (pour tester un point)")
    a = ap.parse_args()
    cfg = yaml.safe_load(open(a.checklist, encoding="utf-8"))
    ids = [p["id"] for p in cfg["points"]]
    if len(ids) != len(set(ids)):
        sys.exit("Identifiants en double dans la check-list.")
    sortie = Path(a.sortie)
    sortie.mkdir(parents=True, exist_ok=True)
    for f in sortie.glob("echec-*.png"):
        f.unlink()
    base = a.url.rstrip("/") + "/" if a.sans_repli else choisir_url(a.url)
    print("Site vérifié :", base)
    v = Verificateur(base, sortie, cfg)
    v.lancer(set(a.points.split(",")) if a.points else None)
    graves = v.rapport()
    print("Rapport :", sortie / "rapport.md")
    sys.exit(1 if graves else 0)


if __name__ == "__main__":
    main()
