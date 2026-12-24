"""Crée chez Formbricks les deux questionnaires de la bêta (« avant » et « après ») et écrit assets/beta-config.json.

Lancé à la main par .github/workflows/beta.yml (onglet Actions, « Questionnaires bêta »).
Clé : secret GitHub FORMBRICKS_API_KEY (jamais dans le code). Environment ID : saisi au lancement (il n'est pas secret).
Les formulaires sont affichés par le site (assets/beta.js) ; ici on ne crée que le réceptacle des réponses,
avec les mêmes identifiants de questions et les mêmes libellés français. Relancer ne recrée pas un questionnaire
déjà présent (même nom) : on reprend son identifiant.
"""
import json, os, sys, urllib.request, urllib.error
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
BASE = os.environ.get("FORMBRICKS_BASE", "https://app.formbricks.com").rstrip("/")
CACHES = ["tid", "groupe", "par", "langue", "mode", "page"]


def un(i, q, choix):
    return {"id": i, "type": "multipleChoiceSingle", "headline": {"default": q}, "required": False,
            "choices": [{"id": f"{i}{n}", "label": {"default": c}} for n, c in enumerate(choix)]}


def plusieurs(i, q, choix):
    d = un(i, q, choix)
    d["type"] = "multipleChoiceMulti"
    return d


def texte(i, q, long=False, email=False):
    return {"id": i, "type": "openText", "headline": {"default": q}, "required": False,
            "inputType": "email" if email else "text", "longAnswer": long, "charLimit": {"enabled": False}}


OUTILS = ["Camptocamp", "Skitour.fr", "Site de Météo-France (BERA)", "Iphigénie", "bergfex", "alpenvereinaktiv",
          "Site d'un service avalanche (LWD, avalanche.report…)", "Skitourenguru", "White Risk", "Komoot", "Outdooractive",
          "Strava", "Un guide, un club ou des amis", "Rien de particulier", "Autre"]
PROFIL = un("profil", "Vous êtes…", ["Pratiquant·e", "Guide, accompagnateur·rice ou moniteur·rice", "Pisteur·se ou secouriste", "Autre professionnel de la montagne"])
HIVER = plusieurs("hiver", "L'hiver, vous pratiquez…", ["Ski de randonnée", "Freeride, hors-piste", "Raquettes", "Montée sur piste en peau", "Alpinisme hivernal", "Cascade de glace", "Ski de piste seulement"])
OUTIL = un("outil", "Pour préparer une sortie, votre outil principal ?", OUTILS)
OUTIL_AUTRE = texte("outil_autre", "Lequel ?")

AVANT = [PROFIL, HIVER,
         un("sorties", "Combien de sorties en montagne l'hiver ?", ["0 à 5", "6 à 15", "16 à 30", "Plus de 30"]),
         OUTIL, OUTIL_AUTRE,
         texte("autres_outils", "D'autres outils que vous utilisez parfois ?"),
         texte("manque", "Qu'est-ce qui vous manque dans les outils que vous utilisez ?", long=True)]
APRES = [PROFIL, HIVER, OUTIL, OUTIL_AUTRE,
         plusieurs("essaye", "Qu'avez-vous essayé ?", ["La carte", "Le bulletin", "Vérifier un itinéraire", "Trouver une sortie", "Apprendre", "Sortie en groupe"]),
         un("compare", "Par rapport à ce que vous utilisez déjà, La Bonne Trace…", ["le remplacerait", "le compléterait", "ne m'apporte pas grand-chose"]),
         texte("aide", "Qu'est-ce qui vous a été utile ?", long=True),
         texte("gene", "Qu'est-ce qui vous a gêné, ou qu'est-ce qui manque ?", long=True),
         {"id": "nps", "type": "nps", "headline": {"default": "Le recommanderiez-vous à un·e ami·e qui fait de la montagne ?"}, "required": False,
          "lowerLabel": {"default": "Pas du tout"}, "upperLabel": {"default": "Sans hésiter"}},
         plusieurs("ete", "Et hors de l'hiver, quelles autres activités de montagne pratiquez-vous ?", ["Randonnée", "Trail", "Alpinisme", "Escalade", "Via ferrata", "VTT", "Canyoning", "Parapente", "Pas de montagne l'été"]),
         texte("email", "Envie de suivre la suite ? (e-mail)", email=True),
         plusieurs("contact", "Accord pour être recontacté·e", ["J'accepte d'être recontacté·e pour contribuer", "Non"])]


# Signalements de terrain (assets/signaler.js) : toutes les valeurs arrivent en texte.
SIGNALEMENT = [texte(i, i) for i in ("type", "lat", "lon", "date", "role", "pseudo", "texte", "details", "photo", "code", "langue")]


def api(method, path, key, body=None):
    req = urllib.request.Request(BASE + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"x-api-key": key, "Content-Type": "application/json", "Accept": "application/json",
                                          "User-Agent": "labonnetrace-robot"})
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            return json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"{method} {path} : HTTP {e.code} {e.read().decode(errors='replace')[:1500]}")


def questionnaire(nom, questions, env):
    deja = {q["id"] for q in questions}
    caches = [c for c in CACHES if c not in deja]
    return {"environmentId": env, "name": nom, "type": "link", "status": "inProgress",
            "welcomeCard": {"enabled": False}, "questions": questions,
            "hiddenFields": {"enabled": bool(caches), "fieldIds": caches},
            "endings": [{"id": "fin", "type": "endScreen", "headline": {"default": "Merci !"}}]}


def main():
    key = os.environ.get("FORMBRICKS_API_KEY", "").strip()
    env = (sys.argv[1] if len(sys.argv) > 1 else os.environ.get("FORMBRICKS_ENV", "")).strip()
    journal = []
    if not key:
        sys.exit("Secret FORMBRICKS_API_KEY absent : voir docs/beta.md.")
    if not env:
        sys.exit("Environment ID manquant : le saisir au lancement du robot.")
    existants = {}
    try:
        lst = api("GET", "/api/v1/management/surveys", key)
        for s in lst.get("data", lst if isinstance(lst, list) else []):
            if s.get("environmentId") == env:
                existants[s.get("name")] = s.get("id")
        journal.append(f"questionnaires déjà présents : {len(existants)}")
    except Exception as e:
        journal.append(f"liste impossible : {e}")
    ids = {}
    for k, nom, qs in (("avant", "Bêta — avant", AVANT), ("apres", "Bêta — après", APRES), ("signalements", "Signalements de terrain", SIGNALEMENT)):
        if nom in existants:
            ids[k] = existants[nom]
            journal.append(f"{nom} : déjà là ({ids[k]})")
            continue
        try:
            r = api("POST", "/api/v1/management/surveys", key, questionnaire(nom, qs, env))
            ids[k] = (r.get("data") or r).get("id")
            journal.append(f"{nom} : créé ({ids[k]})")
        except Exception as e:
            journal.append(f"{nom} : ÉCHEC {e}")
    out = RACINE / "robot" / "beta"
    out.mkdir(parents=True, exist_ok=True)
    (out / "journal.md").write_text("# Questionnaires bêta\n\n" + "\n".join("- " + j for j in journal) + "\n", encoding="utf-8")
    print("\n".join(journal))
    if ids.get("signalements"):
        # Le formulaire Signaler passe de l'e-mail à Formbricks.
        sp = RACINE / "assets" / "signaler-config.json"
        sc = json.loads(sp.read_text(encoding="utf-8")) if sp.exists() else {}
        sc["provider"] = "formbricks"
        sc.setdefault("formbricks", {}).update({"base": BASE, "environmentId": env, "surveyId": ids["signalements"]})
        sp.write_text(json.dumps(sc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        journal.append("assets/signaler-config.json : signalements branchés sur Formbricks")
        (out / "journal.md").write_text("# Questionnaires bêta\n\n" + "\n".join("- " + j for j in journal) + "\n", encoding="utf-8")
        print(journal[-1])
    if ids.get("avant") and ids.get("apres"):
        cfg = {"_aide": "Écrit par robot/beta_questionnaires.py. Rien de secret ici.", "base": BASE, "environmentId": env, "avant": ids["avant"], "apres": ids["apres"]}
        (RACINE / "assets" / "beta-config.json").write_text(json.dumps(cfg, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print("assets/beta-config.json écrit")
    else:
        sys.exit(1)


if __name__ == "__main__":
    main()
