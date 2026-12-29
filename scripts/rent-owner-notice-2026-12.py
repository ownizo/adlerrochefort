#!/usr/bin/env python3
"""
Seguro de perda de rendas — deixar claro que é para proprietários (29 dez. 2026).

Chegavam contactos de inquilinos. Em cada uma das cinco línguas acrescenta:
um aviso no topo, uma nota no formulário, o texto do cartão "Pode contratar"
e uma pergunta frequente (visível e em JSON-LD). O inquilino pode fazer o
pedido, mas o tomador e beneficiário é sempre o proprietário.

Idempotente. Correr depois de build-perda-rendas-pages.py.
Run: python3 scripts/rent-owner-notice-2026-12.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "public"
DATE = "2026-12-29"
MARK = "<!-- AR-RENT-OWNER -->"

PAGES = {
    "seguros/perda-de-rendas": dict(
        head="Seguro para proprietários, não para inquilinos.",
        body="O inquilino pode fazer o pedido, mas o tomador e beneficiário do seguro é sempre o proprietário do imóvel.",
        form="É inquilino? Pode enviar o pedido, mas a proposta e a apólice são sempre feitas em nome do proprietário.",
        elig=("O inquilino e o fiador não podem ser tomadores do seguro.",
              "O inquilino pode fazer o pedido, mas o tomador e beneficiário é sempre o proprietário; o inquilino e o fiador não podem ser tomadores do seguro."),
        q="Sou inquilino. Posso pedir este seguro?",
        a="Pode fazer o pedido, por exemplo quando o senhorio exige o seguro para assinar o contrato. No entanto, o tomador e beneficiário é sempre o proprietário: a apólice é feita em nome dele e é ele quem recebe as rendas em falta. O seguro não protege o inquilino nem o dispensa de pagar a renda.",
        h1=("<h1>Seguro de <em>perda de rendas</em></h1>", "<h1>Seguro de perda de rendas <em>para proprietários</em></h1>"),
    ),
    "en/rent-guarantee-insurance-portugal": dict(
        head="Insurance for landlords, not for tenants.",
        body="A tenant can send the request, but the policyholder and beneficiary is always the owner of the property.",
        form="Are you the tenant? You can send the request, but the proposal and the policy are always in the owner's name.",
        elig=("Tenants and guarantors cannot be the policyholder.",
              "A tenant can send the request, but the policyholder and beneficiary is always the owner; tenants and guarantors cannot be the policyholder."),
        q="I am a tenant. Can I ask for this insurance?",
        a="You can send the request, for example when the landlord asks for the insurance before signing the lease. However, the policyholder and beneficiary is always the owner: the policy is in their name and they receive the unpaid rent. It does not protect the tenant or release the tenant from paying the rent.",
    ),
    "es/seguro-impago-alquiler-portugal": dict(
        head="Seguro para propietarios, no para inquilinos.",
        body="El inquilino puede hacer la solicitud, pero el tomador y beneficiario del seguro es siempre el propietario del inmueble.",
        form="¿Es inquilino? Puede enviar la solicitud, pero la propuesta y la póliza se hacen siempre a nombre del propietario.",
        elig=("El inquilino y el avalista no pueden ser tomadores.",
              "El inquilino puede hacer la solicitud, pero el tomador y beneficiario es siempre el propietario; el inquilino y el avalista no pueden ser tomadores."),
        q="Soy inquilino. ¿Puedo solicitar este seguro?",
        a="Puede hacer la solicitud, por ejemplo cuando el propietario exige el seguro para firmar el contrato. Sin embargo, el tomador y beneficiario es siempre el propietario: la póliza se hace a su nombre y es él quien cobra las rentas impagadas. El seguro no protege al inquilino ni le exime de pagar la renta.",
    ),
    "de/mietausfallversicherung-portugal": dict(
        head="Versicherung für Vermieter, nicht für Mieter.",
        body="Der Mieter kann die Anfrage stellen, Versicherungsnehmer und Begünstigter ist jedoch immer der Eigentümer der Immobilie.",
        form="Sind Sie Mieter? Sie können die Anfrage senden, Angebot und Police lauten jedoch immer auf den Namen des Eigentümers.",
        # hífen opcional: a palavra comprida saía do ecrã no telemóvel
        h1=("<h1>Mietausfallversicherung <em>", "<h1>Mietausfall&shy;versicherung <em>"),
        elig=("Mieter und Bürgen können nicht Versicherungsnehmer sein.",
              "Der Mieter kann die Anfrage stellen, Versicherungsnehmer und Begünstigter ist jedoch immer der Eigentümer; Mieter und Bürgen können nicht Versicherungsnehmer sein."),
        q="Ich bin Mieter. Kann ich diese Versicherung anfragen?",
        a="Sie können die Anfrage stellen, zum Beispiel wenn der Vermieter die Versicherung vor Vertragsabschluss verlangt. Versicherungsnehmer und Begünstigter ist jedoch immer der Eigentümer: Die Police lautet auf seinen Namen, und er erhält die ausstehende Miete. Die Versicherung schützt nicht den Mieter und befreit ihn nicht von der Mietzahlung.",
    ),
    "nl/huurgarantieverzekering-portugal": dict(
        head="Verzekering voor verhuurders, niet voor huurders.",
        body="De huurder kan de aanvraag doen, maar de verzekeringnemer en begunstigde is altijd de eigenaar van de woning.",
        form="Bent u huurder? U kunt de aanvraag versturen, maar het voorstel en de polis staan altijd op naam van de eigenaar.",
        h1=("<h1>Huurgarantieverzekering <em>", "<h1>Huurgarantie&shy;verzekering <em>"),
        elig=("Huurders en borgstellers kunnen geen verzekeringnemer zijn.",
              "De huurder kan de aanvraag doen, maar de verzekeringnemer en begunstigde is altijd de eigenaar; huurders en borgstellers kunnen geen verzekeringnemer zijn."),
        q="Ik ben huurder. Kan ik deze verzekering aanvragen?",
        a="U kunt de aanvraag doen, bijvoorbeeld als de verhuurder de verzekering vraagt voordat het huurcontract wordt getekend. De verzekeringnemer en begunstigde is echter altijd de eigenaar: de polis staat op zijn naam en hij ontvangt de onbetaalde huur. De verzekering beschermt de huurder niet en ontslaat de huurder niet van het betalen van de huur.",
    ),
}


def sub1(pattern, repl, s, what):
    s, n = re.subn(pattern, repl, s, count=1, flags=re.S)
    assert n == 1, what
    return s


def rep1(old, new, s):
    assert s.count(old) == 1, (s.count(old), old)
    return s.replace(old, new)


for page, t in PAGES.items():
    f = ROOT / page / "index.html"
    s = f.read_text(encoding="utf-8")
    if MARK in s:
        print("ok (already)", page)
        continue
    notice = (f'\n      {MARK}\n      <p style="margin:0 0 28px;padding:14px 18px;max-width:620px;border-left:3px solid currentColor;'
              f'background:rgba(255,255,255,.1);color:#fff;font-size:15px;line-height:1.6;"><strong>{t["head"]}</strong> {t["body"]}</p>')
    s = sub1(r'(<p class="(?:lp-hero-sub|rgx-sub)">.*?</p>)', lambda m: m[1] + notice, s, "hero")
    s = sub1(r'(<p class="(?:lp-form-sub|rgx-fsub)">.*?)</p>', lambda m: f'{m[1]} <strong>{t["form"]}</strong></p>', s, "form")
    s = rep1(*t["elig"], s)
    if "h1" in t:
        s = rep1(*t["h1"], s)
    s = sub1(r"(<details><summary>)", lambda m: f'<details><summary>{t["q"]}</summary><p>{t["a"]}</p></details>\n    {m[1]}', s, "faq")
    ld = {"@type": "Question", "name": t["q"], "acceptedAnswer": {"@type": "Answer", "text": t["a"]}}
    s = rep1('"@type": "FAQPage", "mainEntity": [', '"@type": "FAQPage", "mainEntity": [' + json.dumps(ld, ensure_ascii=False) + ", ", s)
    s = sub1(r'"dateModified": "[^"]*"', f'"dateModified": "{DATE}"', s, "date")
    for b in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
        json.loads(b)
    f.write_text(s, encoding="utf-8")
    print("patched", page)

sm = ROOT / "sitemap-pages.xml"
x = sm.read_text(encoding="utf-8")
for page in PAGES:
    x = sub1(rf"(<loc>https://adlerrochefort\.com/{page}/</loc>\s*<lastmod>)[^<]*", rf"\g<1>{DATE}", x, "sitemap " + page)
sm.write_text(x, encoding="utf-8")

hub = ROOT / "seguros/index.html"
h = hub.read_text(encoding="utf-8")
h = h.replace("<p>Para senhorios: até 12 meses de renda", "<p>Para proprietários, não para inquilinos: até 12 meses de renda")
hub.write_text(h, encoding="utf-8")
