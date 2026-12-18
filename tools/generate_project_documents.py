from __future__ import annotations

from datetime import date
import argparse
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    Flowable,
    Frame,
    Image,
    KeepTogether,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parents[1]
EMBLEM = ROOT / "frontend/public/assets/drc-government-emblem.png"
PUBLIC_DOCS = ROOT / "frontend/public/documents"
FINAL_DOCS = ROOT / "output/pdf"
SCREENSHOTS = ROOT / "tmp/pdfs/screenshots"
AUTHOR = "LOKALA LOMBOTO Jonathan"
PRESENTATION_DATE = date(2026, 11, 10)
INK = colors.HexColor("#171a1c")
GRAPHITE = colors.HexColor("#202427")
STEEL = colors.HexColor("#545d63")
GOLD = colors.HexColor("#b5963e")
PALE_GOLD = colors.HexColor("#eee8d8")
PAPER = colors.HexColor("#f6f4ed")
LINE = colors.HexColor("#d8d4c9")
MUTED = colors.HexColor("#656d70")
GREEN = colors.HexColor("#537862")
RED = colors.HexColor("#9b3e46")
PAGE_W, PAGE_H = A4


def register_fonts() -> None:
    candidates = [
        (Path("C:/Windows/Fonts/arial.ttf"), Path("C:/Windows/Fonts/arialbd.ttf"), Path("C:/Windows/Fonts/ariali.ttf")),
        (Path("C:/Windows/Fonts/calibri.ttf"), Path("C:/Windows/Fonts/calibrib.ttf"), Path("C:/Windows/Fonts/calibrii.ttf")),
    ]
    for regular, bold, italic in candidates:
        if regular.exists() and bold.exists():
            pdfmetrics.registerFont(TTFont("Institutional", str(regular)))
            pdfmetrics.registerFont(TTFont("Institutional-Bold", str(bold)))
            if italic.exists():
                pdfmetrics.registerFont(TTFont("Institutional-Italic", str(italic)))
            pdfmetrics.registerFontFamily("Institutional", normal="Institutional", bold="Institutional-Bold", italic="Institutional-Italic", boldItalic="Institutional-Bold")
            return
    raise RuntimeError("Arial/Calibri fonts were not found in the Windows font directory.")


register_fonts()
BASE = getSampleStyleSheet()
STYLES = {
    "eyebrow": ParagraphStyle("Eyebrow", fontName="Institutional-Bold", fontSize=8, leading=11, textColor=GOLD, tracking=1.1, spaceAfter=8),
    "title": ParagraphStyle("Title", fontName="Institutional-Bold", fontSize=27, leading=32, textColor=INK, spaceAfter=9),
    "subtitle": ParagraphStyle("Subtitle", fontName="Institutional", fontSize=11, leading=17, textColor=MUTED, spaceAfter=14),
    "h1": ParagraphStyle("H1", fontName="Institutional-Bold", fontSize=17, leading=22, textColor=INK, spaceBefore=9, spaceAfter=9, keepWithNext=True),
    "h2": ParagraphStyle("H2", fontName="Institutional-Bold", fontSize=11, leading=15, textColor=GRAPHITE, spaceBefore=8, spaceAfter=4, keepWithNext=True),
    "body": ParagraphStyle("Body", fontName="Institutional", fontSize=9.1, leading=14, textColor=colors.HexColor("#343a3b"), spaceAfter=7),
    "small": ParagraphStyle("Small", fontName="Institutional", fontSize=7.6, leading=11, textColor=MUTED, spaceAfter=4),
    "bullet": ParagraphStyle("Bullet", fontName="Institutional", fontSize=8.8, leading=13.5, textColor=colors.HexColor("#343a3b"), leftIndent=12, firstLineIndent=-8, bulletIndent=0, spaceAfter=3),
    "tablehead": ParagraphStyle("TableHead", fontName="Institutional-Bold", fontSize=7.2, leading=9.5, textColor=colors.white),
    "table": ParagraphStyle("Table", fontName="Institutional", fontSize=7.1, leading=10, textColor=colors.HexColor("#343a3b")),
    "caption": ParagraphStyle("Caption", fontName="Institutional-Italic" if "Institutional-Italic" in pdfmetrics.getRegisteredFontNames() else "Institutional", fontSize=7.2, leading=10, alignment=TA_CENTER, textColor=MUTED, spaceBefore=5, spaceAfter=7),
    "cover_kicker": ParagraphStyle("CoverKicker", fontName="Institutional-Bold", fontSize=9, leading=14, textColor=colors.HexColor("#d7bd6b"), tracking=1.5, alignment=TA_CENTER),
    "cover_title": ParagraphStyle("CoverTitle", fontName="Institutional-Bold", fontSize=27, leading=33, textColor=colors.HexColor("#f5f3ec"), alignment=TA_CENTER, spaceBefore=15, spaceAfter=12),
    "cover_sub": ParagraphStyle("CoverSub", fontName="Institutional", fontSize=11, leading=17, textColor=colors.HexColor("#d3d4cf"), alignment=TA_CENTER, spaceAfter=20),
    "cover_owner": ParagraphStyle("CoverOwner", fontName="Institutional-Bold", fontSize=12, leading=18, textColor=colors.HexColor("#ead487"), alignment=TA_CENTER, spaceBefore=7),
    "toc": ParagraphStyle("TOC", fontName="Institutional", fontSize=9.2, leading=15, textColor=GRAPHITE, leftIndent=8, spaceAfter=2),
}


class CoverGap(Flowable):
    def __init__(self, height: float):
        super().__init__()
        self.height = height

    def draw(self) -> None:
        pass


class ProjectDocument(BaseDocTemplate):
    def __init__(self, filename: Path, document_no: str, short_title: str, *, edition_date: date):
        self.document_no = document_no
        self.short_title = short_title
        self.edition_label = edition_date.strftime("%d/%m/%Y")
        super().__init__(str(filename), pagesize=A4, rightMargin=20 * mm, leftMargin=20 * mm, topMargin=26 * mm, bottomMargin=20 * mm, title=short_title, author=AUTHOR, subject="PHP-SHIELD RDC — document institutionnel")
        frame = Frame(self.leftMargin, self.bottomMargin, PAGE_W - self.leftMargin - self.rightMargin, PAGE_H - self.topMargin - self.bottomMargin, id="main", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
        self.addPageTemplates([PageTemplate(id="all", frames=frame, onPage=self.decorate)])

    def decorate(self, canvas, doc):
        canvas.saveState()
        if doc.page == 1:
            canvas.setFillColor(INK)
            canvas.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)
            canvas.setFillColor(GRAPHITE)
            canvas.circle(PAGE_W * .5, PAGE_H * .48, 184, stroke=0, fill=1)
            canvas.setStrokeColor(colors.HexColor("#806c31"))
            canvas.setLineWidth(.75)
            canvas.circle(PAGE_W * .5, PAGE_H * .48, 185, stroke=1, fill=0)
            canvas.setStrokeColor(GOLD)
            canvas.setLineWidth(2)
            canvas.line(38 * mm, 37 * mm, PAGE_W - 38 * mm, 37 * mm)
            canvas.setFont("Institutional", 7)
            canvas.setFillColor(colors.HexColor("#aeb1ae"))
            canvas.drawCentredString(PAGE_W / 2, 27 * mm, f"{self.short_title.upper()} · VERSION PUBLIQUE · {self.edition_label}")
            canvas.setFont("Institutional-Bold", 7)
            canvas.setFillColor(colors.HexColor("#d8c176"))
            canvas.drawCentredString(PAGE_W / 2, 21 * mm, f"{AUTHOR} · FONDATEUR ULTIME ET PROPRIÉTAIRE DU PROJET")
        else:
            canvas.setFillColor(PAPER)
            canvas.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)
            canvas.setFillAlpha(.065)
            canvas.drawImage(str(EMBLEM), PAGE_W / 2 - 115, PAGE_H / 2 - 115, width=230, height=230, preserveAspectRatio=True, mask="auto")
            canvas.setFillAlpha(1)
            canvas.drawImage(str(EMBLEM), 20 * mm, PAGE_H - 17 * mm, width=9 * mm, height=9 * mm, preserveAspectRatio=True, mask="auto")
            canvas.setFont("Institutional-Bold", 7)
            canvas.setFillColor(INK)
            canvas.drawString(32 * mm, PAGE_H - 13 * mm, "RÉPUBLIQUE DÉMOCRATIQUE DU CONGO")
            canvas.setFont("Institutional", 6.7)
            canvas.setFillColor(MUTED)
            canvas.drawString(32 * mm, PAGE_H - 17 * mm, "PHP-SHIELD RDC · " + self.short_title.upper())
            canvas.setFont("Institutional-Bold", 6.5)
            canvas.setFillColor(GOLD)
            canvas.drawRightString(PAGE_W - 20 * mm, PAGE_H - 15 * mm, f"DOCUMENT {self.document_no}")
            canvas.setStrokeColor(LINE)
            canvas.setLineWidth(.55)
            canvas.line(20 * mm, PAGE_H - 21 * mm, PAGE_W - 20 * mm, PAGE_H - 21 * mm)
            canvas.line(20 * mm, 15 * mm, PAGE_W - 20 * mm, 15 * mm)
            canvas.setFont("Institutional", 6.4)
            canvas.setFillColor(MUTED)
            canvas.drawString(20 * mm, 10.5 * mm, "ÉDITION PUBLIQUE · " + self.edition_label)
            canvas.setFont("Institutional-Bold", 6.4)
            canvas.setFillColor(STEEL)
            canvas.drawCentredString(PAGE_W / 2, 10.5 * mm, AUTHOR)
            canvas.setFont("Institutional-Bold", 7)
            canvas.setFillColor(INK)
            canvas.drawRightString(PAGE_W - 20 * mm, 10.5 * mm, str(doc.page))
        canvas.restoreState()


def P(text: str, style: str = "body") -> Paragraph:
    return Paragraph(text, STYLES[style])


def bullets(items: list[str]) -> list[Paragraph]:
    return [Paragraph(f"<font color='{GOLD.hexval()}'>●</font>  {item}", STYLES["bullet"]) for item in items]


def heading(title: str, level: str = "h1") -> list[Flowable]:
    return [P(title, level), Table([['']], colWidths=[PAGE_W - 40 * mm], rowHeights=[1], style=TableStyle([("BACKGROUND", (0, 0), (-1, -1), GOLD)])), Spacer(1, 7)]


def note(title: str, body: str, tint=PALE_GOLD, accent=GOLD) -> Table:
    inner = [[P(f"<b>{title}</b><br/>{body}", "small")]]
    return Table(inner, colWidths=[PAGE_W - 50 * mm], style=TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), tint), ("BOX", (0, 0), (-1, -1), .5, LINE),
        ("LINEBEFORE", (0, 0), (0, -1), 2, accent), ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10), ("TOPPADDING", (0, 0), (-1, -1), 8), ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))


def data_table(rows: list[list[str]], widths: list[float], header=True) -> Table:
    converted = []
    for r, row in enumerate(rows):
        style = "tablehead" if header and r == 0 else "table"
        converted.append([P(str(c), style) for c in row])
    table = Table(converted, colWidths=widths, repeatRows=1 if header else 0, hAlign="LEFT")
    rules = [
        ("VALIGN", (0, 0), (-1, -1), "TOP"), ("GRID", (0, 0), (-1, -1), .35, LINE),
        ("LEFTPADDING", (0, 0), (-1, -1), 7), ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 6), ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]
    if header:
        rules.append(("BACKGROUND", (0, 0), (-1, 0), GRAPHITE))
    for row in range(1 if header else 0, len(rows)):
        rules.append(("BACKGROUND", (0, row), (-1, row), colors.white if row % 2 else colors.HexColor("#efede5")))
    table.setStyle(TableStyle(rules))
    return table


def cover(story: list[Flowable], no: str, label: str, title: str, subtitle: str, edition: str) -> None:
    story.extend([CoverGap(17 * mm), P("RÉPUBLIQUE DÉMOCRATIQUE DU CONGO", "cover_kicker"), Spacer(1, 20 * mm)])
    logo = Image(str(EMBLEM), width=43 * mm, height=43 * mm)
    seal = Table([[logo]], colWidths=[49 * mm], rowHeights=[49 * mm], hAlign="CENTER", style=TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f4f1e7")), ("BOX", (0, 0), (-1, -1), 1, GOLD),
        ("ROUNDEDCORNERS", [8, 8, 8, 8]), ("ALIGN", (0, 0), (-1, -1), "CENTER"), ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 2), ("RIGHTPADDING", (0, 0), (-1, -1), 2),
    ]))
    story.extend([seal, Spacer(1, 17 * mm), P(f"DOCUMENT {no} · {label}", "cover_kicker"), P(title, "cover_title"), P(subtitle, "cover_sub"), Spacer(1, 8 * mm), P("Fondateur ultime &amp; propriétaire du projet", "cover_kicker"), P(AUTHOR, "cover_owner"), Spacer(1, 6 * mm), P(edition, "cover_sub"), PageBreak()])


def section_intro(story: list[Flowable], title: str, deck: str):
    story.extend([P("PHP-SHIELD RDC · DOCUMENTATION INSTITUTIONNELLE", "eyebrow"), P(title, "title"), P(deck, "subtitle")])


def add_project_document(path: Path) -> None:
    story: list[Flowable] = []
    cover(story, "01", "PRÉSENTATION DU PROJET", "PHP-SHIELD RDC", "Plateforme de gouvernance de la sécurité applicative PHP et de la résilience cybernétique.", "VISION · ARCHITECTURE · SÉCURITÉ · FEUILLE DE ROUTE · NOVEMBRE 2026")
    section_intro(story, "Présentation du projet", "Une base de décision claire pour comprendre l’ambition, l’architecture proposée et le niveau de maturité actuel.")
    story.extend([note("Statut du document", "Dossier de présentation d’un projet technique proposé pour évaluation. Il ne constitue ni une décision d’achat, ni une homologation, ni une accréditation et ne revendique pas un déploiement institutionnel."), Spacer(1, 11), P("Fiche d’identité", "h2"), data_table([
        ["Élément", "Description"], ["Nom", "PHP-SHIELD RDC — plateforme de gestion de la sécurité des applications PHP."],
        ["Porteur du projet", f"{AUTHOR}, fondateur ultime et propriétaire de l’application."],
        ["Public visé", "Équipes techniques, administrateurs et responsables de gouvernance habilités."],
        ["Périmètre cible", "Actifs applicatifs et environnements explicitement autorisés par leurs responsables."],
        ["Édition", "Dossier public de présentation — 5 novembre 2026."],
    ], [38 * mm, 132 * mm]), Spacer(1, 10), P("Sommaire", "h2")])
    toc = ["01  Synthèse exécutive", "02  Contexte et objectifs", "03  Périmètre fonctionnel", "04  Architecture et flux", "05  Données et contrôles de sécurité", "06  Maturité et feuille de route", "07  Gouvernance et limites", "08  Préparation d’un pilote", "09  Indicateurs de réussite", "10  Glossaire"]
    story.extend([P(x, "toc") for x in toc])
    story.append(PageBreak())

    story.extend(heading("01 · Synthèse exécutive"))
    story.extend([P("PHP-SHIELD RDC vise à fournir un espace de travail centralisé pour inventorier les applications PHP autorisées, comprendre leur environnement technique, organiser l’analyse des dépendances et suivre la correction de constats de sécurité. L’objectif de gestion est concret : lorsqu’une vulnérabilité importante est annoncée, une équipe doit pouvoir repérer rapidement les actifs potentiellement concernés, identifier les interlocuteurs et suivre les actions correctives."),
        P("Le dépôt contient aujourd’hui une interface React/Vite, une API FastAPI de fondation, un modèle de données SQLAlchemy, une première migration Alembic, une base PostgreSQL prévue par Docker Compose et un parcours d’aperçu public. Le site GitHub Pages ne sert que le frontend statique. Les fonctions métier de registre et d’audit sont encore à construire; la démonstration ne doit donc pas être interprétée comme une plateforme de scan en production."),
        note("Positionnement", "Le projet est une proposition technique portée par le fondateur. Toute adoption, connexion à un système réel, désignation d’autorité ou mise en production nécessite une évaluation et une validation explicites par les organismes compétents.", colors.HexColor("#f1e7e3"), RED), Spacer(1, 8), P("Résultats attendus à terme", "h2"), *bullets([
            "Constituer un référentiel maintenu des applications, serveurs, environnements et responsables.",
            "Réduire le délai d’identification des applications touchées par une alerte de sécurité.",
            "Structurer la priorisation du risque et l’affectation des mesures correctives.",
            "Produire des synthèses traçables à partir de données vérifiées et datées.",
            "Déployer des contrôles uniquement sur des périmètres explicitement autorisés.",
        ])])

    story.extend(heading("02 · Contexte et objectifs"))
    story.extend([P("Les équipes qui gèrent des applications PHP ont besoin d’une vue fiable des versions de runtime, dépendances, environnements d’hébergement, résultats d’audit et mesures de remédiation. Un inventaire incomplet transforme une alerte de vulnérabilité en enquête manuelle, parfois urgente. PHP-SHIELD propose de relier ces informations à une gouvernance des accès et à un historique d’opérations."),
        P("Objectifs produit", "h2"), *bullets([
            "Inventorier les applications et leur contexte d’hébergement, avec un propriétaire métier et technique.",
            "Centraliser les versions PHP, SAPIs, extensions et métadonnées utiles aux vérifications autorisées.",
            "Préparer l’audit des dépendances Composer et l’analyse statique de code PHP.",
            "Classer les constats avec sévérité, justification, preuve, périmètre et état de traitement.",
            "Relier les constats aux responsables, échéances, mesures et vérifications de clôture.",
            "Proposer des exports lisibles par les équipes techniques et les décideurs.",
        ]), P("Principes de conception", "h2"), P("Privilégier des données vérifiables et des états vides explicites; séparer démonstration et données opérationnelles; appliquer le moindre privilège; rendre les audits déclenchés, autorisés et journalisables; documenter les limites et les dépendances."), PageBreak()])

    story.extend(heading("03 · Périmètre fonctionnel"))
    story.append(P("Le tableau distingue les éléments d’interface actuellement visibles de capacités encore prévues. Un écran ou un bouton ne constitue pas à lui seul la preuve qu’un moteur métier ou un stockage opérationnel existe."))
    story.append(data_table([
        ["Domaine", "État constaté", "Capacité cible"],
        ["Connexion", "Page de connexion, aperçu démo et API d’authentification de fondation.", "Comptes nominatifs, habilitations, gestion d’échec et contrôles adaptés à l’environnement."],
        ["Vue d’ensemble", "Shell visuel; données vides via API et jeu explicitement simulé en démo.", "Indicateurs fondés sur l’inventaire et les événements persistés."],
        ["Applications", "Vue de module et états d’attente.", "Registre versionné, propriétaire, criticité, cycle de vie et liens d’environnement."],
        ["Infrastructure", "Vue de module et états d’attente.", "Inventaire de serveurs, environnements et relations avec les applications."],
        ["Audits PHP / web", "Écrans préparatoires; aucun scan lancé par l’aperçu.", "Moteurs et adaptateurs isolés, périmètres autorisés, résultats reproductibles."],
        ["Constats & remédiation", "Vues préparatoires; absence de résultats réels dans le dépôt actuel.", "Enregistrement de preuves, priorisation, affectation, suivi et clôture."],
        ["Rapports", "Exports PDF et Excel du tableau de posture disponible.", "Rapports gouvernés, historisés, vérifiés et adaptés aux rôles."],
        ["PWA / interface", "Interface installable, thèmes, recherche et navigation adaptative.", "Amélioration progressive, tests d’accessibilité et cache hors ligne maîtrisé."],
    ], [28 * mm, 65 * mm, 77 * mm]))
    story.extend([Spacer(1, 8), note("Données de démonstration", "Les chiffres affichés en mode aperçu sont illustratifs et signalés comme simulés. Ils ne décrivent pas des serveurs, applications, vulnérabilités ou opérations réels. L’API de fondation retourne un état vide pour le tableau de bord.", colors.HexColor("#f1e7e3"), RED), PageBreak()])

    story.extend(heading("04 · Architecture et flux"))
    story.append(P("L’architecture sépare l’interface statique, l’API et le stockage. Cette séparation permet d’héberger l’aperçu public indépendamment du service privé et de ne pas exposer la base de données dans GitHub Pages."))
    nodes = [
        [P("<b>Interface web</b><br/>React · TypeScript · Vite<br/>PWA · rapports client", "table"), P("<b>API applicative</b><br/>FastAPI · endpoints REST<br/>Session HTTP-only", "table"), P("<b>Stockage relationnel</b><br/>PostgreSQL<br/>SQLAlchemy · Alembic", "table")],
        [P("<b>GitHub Pages</b><br/>Aperçu frontend uniquement", "table"), P("<b>Service privé</b><br/>Authentification et API<br/>à déployer séparément", "table"), P("<b>Schéma initial</b><br/>Utilisateurs · rôles<br/>institutions · services", "table")],
    ]
    arch = Table(nodes, colWidths=[56 * mm, 56 * mm, 56 * mm], rowHeights=[24 * mm, 22 * mm], hAlign="CENTER")
    arch.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#e9e4d5")), ("BACKGROUND", (0, 1), (-1, 1), colors.white), ("GRID", (0, 0), (-1, -1), .5, LINE), ("ALIGN", (0, 0), (-1, -1), "CENTER"), ("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 7), ("RIGHTPADDING", (0, 0), (-1, -1), 7)]))
    story.extend([arch, P("Vue logique de référence — les moteurs d’audit et la persistance métier ne sont pas encore intégrés.", "caption"), P("Composants du dépôt", "h2"), data_table([
        ["Couche", "Technologies et rôle"],
        ["Frontend", "React, TypeScript et Vite; thème clair/sombre, navigation par modules, connexion, aperçu et exports PDF/XLSX."],
        ["Backend", "FastAPI; santé, authentification de fondation, consultation de session, déconnexion et réponse dashboard vide."],
        ["Identité", "SQLAlchemy définit utilisateurs actifs, empreinte de mot de passe, rôles, institutions et départements."],
        ["Migrations", "Alembic fournit la migration initiale des tables d’identité et d’organisation."],
        ["Exécution", "Docker Compose décrit les services de développement; secrets et paramètres réels restent à configurer."],
        ["Publication", "GitHub Actions construit l’interface et publie l’aperçu Pages; cela ne déploie pas l’API ni PostgreSQL."],
    ], [34 * mm, 136 * mm]), Spacer(1, 9), note("Limite de déploiement", "GitHub Pages ne peut pas exécuter le backend FastAPI ni joindre la base PostgreSQL. L’URL publique sert un aperçu statique. Un environnement institutionnel exigerait une API dédiée, des secrets protégés, un domaine contrôlé et une validation de sécurité."), PageBreak()])

    story.extend(heading("05 · Données et contrôles de sécurité"))
    story.extend([P("La base relationnelle commence par les entités d’identité et d’organisation. Les objets applicatifs métier, les résultats d’audit, les vulnérabilités et les actions de remédiation ne sont pas encore modélisés dans cette version."), P("Contrôles déjà présents dans la fondation", "h2"), *bullets([
        "Les mots de passe sont vérifiés par empreinte côté serveur; le flux d’administration initial est une commande de bootstrap interactive.",
        "Les sessions utilisent un cookie signé HTTP-only avec durée de huit heures et SameSite=Lax; l’attribut Secure est activé hors développement.",
        "L’API autorise les origines CORS explicitement déclarées et exige un secret d’au moins 32 caractères hors développement.",
        "Aucune inscription publique n’est prévue; la création initiale d’un administrateur est manuelle côté serveur.",
        "Les journaux, restrictions d’accès métier, MFA et limite distribuée des tentatives demeurent à finaliser avant usage réel.",
    ]), P("Socle de données", "h2"), data_table([
        ["Entité initiale", "Rôle"], ["Utilisateur", "Adresse unique, empreinte de mot de passe, état actif et horodatages."],
        ["Rôle", "Nom de rôle et relation plusieurs-à-plusieurs avec les comptes."],
        ["Institution", "Organisation de rattachement, avec nom unique."],
        ["Département", "Service lié à une institution; suppression de l’institution protégée par contrainte."],
    ], [42 * mm, 128 * mm]), Spacer(1, 8), note("Règle opérationnelle", "Tout contrôle actif doit viser un actif confié ou explicitement autorisé, un périmètre limité, une fenêtre approuvée, un propriétaire averti et un plan de retour arrière. L’aperçu public ne doit jamais être utilisé comme preuve d’un scan réel.", colors.HexColor("#f1e7e3"), RED), PageBreak()])

    story.extend(heading("06 · Maturité et feuille de route"))
    story.append(P("Les phases suivantes donnent un ordre de réalisation proposé. Une étape est considérée prête seulement lorsqu’elle a une logique vérifiable, des contrôles d’accès, des validations, un comportement d’erreur documenté et des tests appropriés."))
    story.append(data_table([
        ["Phase", "Contenu envisagé", "Critère de sortie"],
        ["1 · Fondation", "Structure, interface, identité visuelle, API, schéma initial, authentification de base, migrations, conteneurs et CI.", "Installation reproductible; migration depuis une base vide; tests des parcours et des erreurs."],
        ["2 · Cœur PHP-SHIELD", "Registre, inventaire, versions PHP, dépendances Composer, premiers constats et priorisation.", "Données persistées; permissions; preuves; tests métier; aucun résultat non vérifié."],
        ["3 · Analyses avancées", "Adaptateurs Semgrep/PHPStan/Psalm/ZAP selon les besoins; exécutions isolées; suivi de remédiation.", "Autorisation vérifiée; exécution contenue; traçabilité; gestion des délais et résultats."],
        ["4 · Gouvernance", "Rapports, exports, audit trail, alertes d’avis de sécurité et règles de conservation.", "Données sources réconciliées; attribution; historiques et contrôle de publication."],
        ["5 · Préparation pilote", "Essais intégrés, sécurité, sauvegarde/restauration, procédures et réception.", "Validation technique, procédures approuvées et plan de continuité testé."],
    ], [27 * mm, 78 * mm, 65 * mm]))
    story.extend([Spacer(1, 9), P("Les outils d’analyse sont des pistes d’intégration, pas des capacités actuellement déployées. Leur sélection devra être compatible avec les contraintes d’exploitation, de licence, de confidentialité et de sécurité de l’environnement retenu."), P("Gestion de version", "h2"), P("Le dépôt est la source du code. Les secrets ne doivent pas être versionnés. Les modifications doivent passer par des revues, des contrôles automatisés, un suivi des migrations et une procédure de publication. Un succès GitHub Pages atteste de la publication du frontend, pas d’une mise en service opérationnelle de l’ensemble du produit."), PageBreak()])

    story.extend(heading("07 · Gouvernance, risques et limites"))
    story.extend([P("La plateforme vise un contexte institutionnel sensible. Il faut éviter toute ambiguïté entre proposition, démonstration, pilote autorisé et système accrédité. Les données opérationnelles ne doivent entrer qu’après désignation des responsables, définition de la classification et validation du dispositif d’hébergement."), data_table([
        ["Risque", "Réponse attendue"],
        ["Maturité surestimée", "Étiqueter clairement les écrans en construction, les données démo et les intégrations planifiées."],
        ["Accès inadapté", "Finaliser les rôles et permissions au niveau métier, MFA selon politique, révocation et journalisation."],
        ["Audit hors périmètre", "Exiger une autorisation documentée, une cible et une fenêtre; isoler le moteur; limiter les requêtes."],
        ["Exposition de données", "Chiffrement en transit et au repos, secrets gérés, minimisation, sauvegardes protégées et règles de rétention."],
        ["Dépendance à un service", "Surveiller les composants, corriger les vulnérabilités, documenter versions et procédure de mise à jour."],
        ["Rapport trompeur", "Date, origine, version, périmètre, hypothèses et statut de validation affichés sur chaque export."],
    ], [42 * mm, 128 * mm]), Spacer(1, 9), P("Périmètre de responsabilité", "h2"), P("Les propriétaires des actifs autorisent les contrôles et valident les constats. Les administrateurs gèrent l’environnement et les comptes. Les auditeurs déclenchent les contrôles permis et documentent les preuves. Les décideurs approuvent les priorités et les ressources. Le porteur du projet fournit le produit à évaluer; les institutions compétentes conservent la décision d’adoption, d’hébergement et d’accréditation."), note("Aucune approbation revendiquée", "Les mentions DRC, DANTIC et Présidence décrivent le contexte de conception visé. Elles ne signifient pas que le produit est une plateforme officielle ou validée par ces institutions.", colors.HexColor("#f1e7e3"), RED), PageBreak()])

    story.extend(heading("08 · Préparation d’un pilote"))
    story.extend([P("Avant un pilote, réunir le propriétaire métier, le responsable technique, l’administrateur d’infrastructure, le responsable sécurité, le référent protection des données et les personnes chargées de l’exploitation. Le pilote doit être limité à quelques actifs explicitement autorisés et à des données de test maîtrisées."), P("Préparation technique", "h2"), *bullets([
        "Choisir un hébergement privé pour API et base de données; isoler développement, test et production.",
        "Configurer HTTPS, secrets uniques et rotation, origines web, sauvegarde chiffrée et surveillance des erreurs.",
        "Définir rôles, droits sur les actifs, processus d’arrivée/départ et revue périodique des accès.",
        "Établir les règles de collecte, classification, durée de conservation et accès aux preuves.",
        "Définir autorisations de scan, limites de débit, plages horaires, coordonnées d’urgence et procédure d’arrêt.",
        "Valider une restauration de sauvegarde et la reprise après indisponibilité de l’API ou de la base.",
        "Tester les migrations depuis une base vide puis depuis une version antérieure réaliste.",
    ]), P("Décisions à obtenir avant le pilote", "h2"), data_table([
        ["Décision", "Évidence attendue"], ["Autorisation de périmètre", "Liste des applications, environnements, propriétaires, plages et opérations permises."],
        ["Gouvernance des données", "Classification, responsabilités, conservation, localisation et règles d’accès."],
        ["Modèle d’exploitation", "Hébergement, supervision, sauvegardes, mises à jour, astreinte et plan d’incident."],
        ["Réception", "Tests signés, seuils de qualité, limites reconnues et mécanisme de désactivation."],
    ], [48 * mm, 122 * mm]), PageBreak()])

    story.extend(heading("09 · Indicateurs de réussite"))
    story.append(P("Les indicateurs devront être calculés à partir d’enregistrements horodatés et contrôlés; les valeurs d’exemple de la démonstration ne sont pas des résultats de référence."))
    story.append(data_table([
        ["Indicateur", "Définition proposée", "Usage"],
        ["Couverture d’inventaire", "Actifs connus et validés / périmètre déclaré.", "Identifier les angles morts et les écarts de registre."],
        ["Délai d’affectation", "Temps entre un constat validé et l’assignation d’un responsable.", "Mesurer la réactivité de gouvernance."],
        ["Délai de correction", "Temps de la validation au correctif confirmé, ventilé par sévérité.", "Prioriser les risques et améliorer la coordination."],
        ["Âge des constats", "Nombre et durée des constats encore ouverts par niveau.", "Repérer les retards et les besoins d’escalade."],
        ["Taux de vérification", "Actions corrigées dont le résultat est contrôlé après changement.", "Éviter une clôture uniquement déclarative."],
        ["Qualité des données", "Part des actifs avec responsable, version et date de révision connus.", "Évaluer la fiabilité de l’inventaire."],
    ], [37 * mm, 79 * mm, 54 * mm]))
    story.extend([Spacer(1, 9), P("Aucun seuil universel ne doit être inventé. Les responsables métier et sécurité fixeront les objectifs selon le risque, les contraintes de service et la politique en vigueur."), P("Conclusion", "h2"), P("PHP-SHIELD RDC propose une trajectoire cohérente pour structurer la sécurité des applications PHP, à condition de transformer le socle actuel en produit gouverné, éprouvé et exploité. La priorité suivante est d’achever le registre et son modèle de permissions, puis de connecter un premier parcours de données contrôlé, avec migrations et tests d’intégration."), PageBreak()])

    story.extend(heading("10 · Glossaire"))
    story.append(data_table([
        ["Terme", "Définition"], ["Actif", "Application, service ou infrastructure inscrite au périmètre de gestion."],
        ["Audit autorisé", "Analyse lancée avec l’accord du propriétaire, sur un périmètre et une fenêtre définis."],
        ["Constat", "Observation de sécurité appuyée par une preuve et un contexte de validation."],
        ["CVE", "Identifiant public de référence d’une vulnérabilité divulguée."],
        ["Composer", "Gestionnaire de dépendances PHP et manifeste du graphe de composants."],
        ["MFA", "Authentification multifacteur; son activation n’est pas encore intégrée à la fondation décrite."],
        ["Migration", "Évolution versionnée et reproductible du schéma de base de données."],
        ["PWA", "Application web progressive installable; elle n’embarque pas l’API privée."],
        ["SAST", "Analyse statique du code source sans exécution de l’application cible."],
        ["SCA", "Analyse des composants et dépendances logiciels."],
        ["Remédiation", "Action documentée visant à corriger ou réduire un risque confirmé."],
        ["Périmètre", "Ensemble explicite des actifs, opérations et limites autorisés pour une analyse."],
    ], [36 * mm, 134 * mm]))
    story.extend([Spacer(1, 13), note("Propriété du projet", f"PHP-SHIELD RDC est présenté dans ce dossier comme un projet fondé et détenu par {AUTHOR}. Toute décision d’adoption ou de déploiement institutionnel reste soumise à l’évaluation des autorités compétentes.", colors.HexColor("#e8e3d2"), GOLD)])
    doc = ProjectDocument(path, "01", "Présentation du projet", edition_date=PRESENTATION_DATE)
    doc.build(story)


def add_screenshot(story: list[Flowable], filename: str, caption: str):
    image_path = SCREENSHOTS / filename
    if not image_path.exists():
        raise FileNotFoundError(f"The illustrated user manual requires a real application screenshot at {image_path}")
    im = Image(str(image_path))
    frame_width = PAGE_W - 40 * mm
    padding = 4
    max_width = frame_width - 2 * padding
    max_height = 106 * mm
    scale = min(max_width / im.imageWidth, max_height / im.imageHeight)
    im.drawWidth = im.imageWidth * scale
    im.drawHeight = im.imageHeight * scale
    frame = Table([[im]], colWidths=[frame_width], hAlign="CENTER", style=TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.white), ("BOX", (0, 0), (-1, -1), .7, LINE),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("LEFTPADDING", (0, 0), (-1, -1), padding), ("RIGHTPADDING", (0, 0), (-1, -1), padding),
        ("TOPPADDING", (0, 0), (-1, -1), padding), ("BOTTOMPADDING", (0, 0), (-1, -1), padding),
    ]))
    story.append(KeepTogether([frame, P(caption, "caption")]))


def add_manual_document(path: Path, *, screenshots: bool) -> None:
    story: list[Flowable] = []
    edition_date = date.today()
    doc = ProjectDocument(path, "02", "Manuel d’utilisation", edition_date=edition_date)

    def figure(number: int, filename: str, caption: str, steps: list[tuple[str, str]]) -> None:
        if screenshots:
            add_screenshot(story, filename, f"Capture {number:02d} · {caption}")
            return
        step_width = 170 * mm / len(steps)
        flow = Table(
            [[P(f"<b>{index + 1:02d} · {label}</b><br/>{description}", "table") for index, (label, description) in enumerate(steps)]],
            colWidths=[step_width] * len(steps),
            style=TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), PALE_GOLD),
                ("BOX", (0, 0), (-1, -1), .5, LINE),
                ("INNERGRID", (0, 0), (-1, -1), .5, LINE),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LINEABOVE", (0, 0), (-1, 0), 1.5, GOLD),
                ("LEFTPADDING", (0, 0), (-1, -1), 9),
                ("RIGHTPADDING", (0, 0), (-1, -1), 9),
                ("TOPPADDING", (0, 0), (-1, -1), 9),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
            ]),
        )
        story.append(KeepTogether([flow, P(f"Schéma {number:02d} · {caption}", "caption")]))

    cover(story, "02", "MANUEL D’UTILISATION", "Guide utilisateur", "Parcours détaillé de l’espace PHP-SHIELD RDC, de la connexion aux exports.", f"GUIDE PRATIQUE · ÉDITION DU {doc.edition_label}")
    section_intro(story, "Manuel d’utilisation", "Découvrez l’aperçu public, apprenez à lire ses indicateurs et téléchargez votre premier rapport.")
    edition = ("Les quatre captures d’écran montrent la version de production de PHP-SHIELD RDC exécutée localement."
               if screenshots else "Les schémas de parcours reprennent les commandes de l’interface.")
    story.extend([note("Édition publique", f"{edition} Les valeurs de l’aperçu sont simulées. Ouvrez <link href='https://propheticpowerfulman.github.io/php-shield-DRC/' color='#61501d'><u>PHP-SHIELD RDC</u></link> pour suivre les étapes dans l’application."), P("Repères rapides", "h2"), data_table([
        ["Vous voulez…", "Où aller"], ["Découvrir l’application sans compte serveur", "Depuis l’écran de connexion, choisir « Ouvrir l’aperçu public »."],
        ["Tester la navigation", "Utiliser le menu latéral ou rechercher un module dans l’en-tête."],
        ["Générer un rapport", "Ouvrir Rapports, contrôler le badge de source, puis choisir PDF ou Excel."],
        ["Installer l’application", "Choisir Installer la PWA et suivre les étapes du navigateur."],
        ["Obtenir un accès institutionnel", "Contacter l’administrateur de votre organisation."],
    ], [58 * mm, 112 * mm]), Spacer(1, 10), P("Sommaire", "h2"), *[P(x, "toc") for x in ["01  Préparer l’accès", "02  Lire l’écran de connexion", "03  Ouvrir l’aperçu de démonstration", "04  Comprendre le tableau de bord", "05  Naviguer dans les modules", "06  Utiliser la recherche", "07  Produire un rapport PDF ou Excel", "08  Thème, installation et mise à jour", "09  Affichage mobile et tablette", "10  Dépannage et sécurité", "11  Foire aux questions"]], PageBreak()])

    story.extend(heading("01 · Préparer l’accès"))
    story.extend([P("La version publique de PHP-SHIELD RDC sur GitHub Pages permet de découvrir les écrans et d’essayer les exports. Seule l’interface y est hébergée. L’accès à des données réelles nécessite un serveur distinct et un compte autorisé."), P("Pour parcourir l’aperçu", "h2"), *bullets([
        "Utiliser un navigateur récent avec JavaScript activé et une connexion HTTPS.",
        "Aucun compte réel n’est requis pour l’aperçu public.",
        "Les deux documents de référence se téléchargent depuis le bloc « Documentation du projet » de l’écran de connexion.",
        "Pour un environnement de développement connecté, consulter le README et l’administrateur de l’API.",
    ]), P("Accès de démonstration", "h2"), data_table([
        ["Méthode", "Instructions"], ["Par bouton", "Sur l’écran de connexion, choisir « Ouvrir l’aperçu public ». C’est la méthode la plus simple."],
        ["Par identifiants", "Dépliez « Identifiants de démonstration ». Saisissez demo@php-shield.cd dans « Adresse professionnelle » et RDC-DEMO-2026 dans « Mot de passe », puis choisissez « Ouvrir ma session »."],
        ["Données", "La démonstration reste en lecture seule. Les exemples ne proviennent d’aucune infrastructure réelle."],
    ], [47 * mm, 123 * mm]), Spacer(1, 8), note("Ne pas réutiliser", "Les identifiants ci-dessus ne sont pas des identifiants institutionnels ni un accès au backend privé. Ne transmettez pas de secrets réels à la page de démonstration.", colors.HexColor("#f1e7e3"), RED), PageBreak()])

    story.extend(heading("02 · Lire l’écran de connexion"))
    story.append(P("Le témoin « API non connectée » indique que le service d’authentification est inaccessible. L’aperçu et les documents restent disponibles. Pour entrer sans compte, sélectionnez « Ouvrir l’aperçu public » sous le formulaire."))
    figure(1, "01-login.png", "Connexion, accès à la démonstration et téléchargement des deux guides.", [
        ("Connexion", "Saisir les identifiants si le service est connecté."),
        ("Aperçu public", "Ouvrir une session de démonstration depuis l’accueil."),
        ("Documentation", "Télécharger la présentation ou le manuel en PDF."),
    ])
    story.extend([P("Se connecter avec un compte de votre organisation", "h2"), *bullets([
        "Sur le site privé de votre organisation, vérifiez que le témoin indique « Authentification disponible ».",
        "Entrez votre adresse professionnelle et votre mot de passe. L’icône en forme d’œil affiche ou masque la saisie.",
        "Cliquez sur « Ouvrir ma session ». En cas de refus, vérifiez votre adresse et le verrouillage des majuscules.",
        "La commande « Accès oublié ? » invite à contacter l’administrateur. Elle n’envoie pas de lien par courriel.",
    ]), P("Télécharger les documents", "h2"), P("Dans « Documentation du projet », sélectionnez « Présentation du projet » pour consulter la vision et la feuille de route, ou « Manuel d’utilisation » pour retrouver ces instructions. Le PDF s’enregistre dans les téléchargements du navigateur."), PageBreak()])

    story.extend(heading("03 · Ouvrir l’aperçu de démonstration"))
    story.extend([P("Sélectionnez « Ouvrir l’aperçu public ». Dans la vue d’ensemble, le bandeau « Jeu de démonstration · données simulées » confirme l’ouverture de la démonstration en lecture seule."), P("Ce que l’aperçu permet", "h2"), *bullets([
        "Parcourir les vues du menu et la présentation des différents espaces.",
        "Observer le rendu des indicateurs et des graphiques d’illustration.",
        "Tester le thème, la recherche et les exports PDF/Excel de posture.",
        "Comparer l’affichage sur ordinateur, tablette et téléphone.",
    ]), P("Ce qu’il ne fait pas", "h2"), *bullets([
        "Aucun inventaire réel, audit de code, scan web ou contrôle d’infrastructure n’est lancé.",
        "Les rubriques Applications, Infrastructure, Vulnérabilités, Audits et Remédiation décrivent leur futur contenu. Elles ne permettent pas encore d’enregistrer des données.",
        "L’aperçu s’exécute dans le navigateur. Après un rechargement, rouvrez la démonstration depuis la page de connexion.",
        "Les rapports de posture générés en mode aperçu reprennent des valeurs de démonstration et portent une mention correspondante.",
    ]), Spacer(1, 8), note("Interpréter les graphiques", "Les métriques affichées après entrée en mode démo servent à expliquer les visualisations. Elles ne constituent pas une mesure de maturité, un résultat de scan ou une statistique institutionnelle."), PageBreak()])

    story.extend(heading("04 · Comprendre le tableau de bord"))
    story.append(P("Repérez d’abord la source des données dans le bandeau. Lisez ensuite les quatre indicateurs de la « Vue de la posture », puis faites défiler la page pour examiner les constats et les graphiques."))
    figure(2, "02-overview.png", "Vue d’ensemble et indicateurs du jeu de démonstration.", [
        ("Source", "Repérer le bandeau de démonstration."),
        ("Indicateurs", "Lire les volumes et les taux de couverture."),
        ("Graphiques", "Comparer l’activité et la sévérité des constats."),
    ])
    story.extend([P("Lire les indicateurs", "h2"), data_table([
        ["Zone", "Comment lire les exemples"], ["Applications / Serveurs", "L’inventaire simulé compte 128 applications et 24 serveurs."],
        ["Couverture des audits", "96 applications sur 128 ont été auditées, soit 75 %. Il en reste 32."],
        ["Corrections clôturées", "64 actions sur 75 sont clôturées, soit 85 % après arrondi. Les 11 autres restent ouvertes."],
        ["Vulnérabilités ouvertes", "Les 75 constats se répartissent en 2 critiques, 9 élevés, 23 modérés et 41 faibles."],
        ["Évolution des audits", "La courbe passe de 8 audits en juin à 25 en novembre, soit 17 de plus."],
    ], [43 * mm, 127 * mm]), Spacer(1, 8), P("Le graphique en anneau indique la part de chaque niveau de sévérité. Par exemple, les 2 constats critiques représentent environ 3 % des 75 constats. Consultez les effectifs de la légende pour retrouver les valeurs exactes."), PageBreak()])

    story.extend(heading("05 · Naviguer dans les modules"))
    story.append(P("Dans le menu, choisissez « Infrastructure » sous « Pilotage ». Sur téléphone, ouvrez d’abord le menu avec le bouton à trois lignes. Il se referme dès que vous sélectionnez une rubrique. Le titre de la vue reste visible dans l’en-tête."))
    figure(3, "03-module.png", "Infrastructure. « Raccordement en attente » indique que l’inventaire reste à connecter.", [
        ("Menu ou recherche", "Choisir « Infrastructure », par exemple."),
        ("Module", "Confirmer le nom de la rubrique dans l’en-tête."),
        ("État des données", "Consulter le résumé et les prérequis de raccordement."),
    ])
    story.extend([data_table([
        ["Module", "Ce que présente la vue actuelle", "Niveau fonctionnel"],
        ["Vue d’ensemble", "Indicateurs et graphiques.", "Exemples simulés ou données de l’API."],
        ["Applications", "Registre et état du raccordement.", "Aucune application enregistrée dans l’aperçu."],
        ["Infrastructure", "Serveurs, environnements et suivi.", "L’inventaire reste à connecter."],
        ["Vulnérabilités", "Registre des constats.", "Aucun résultat réel ne s’affiche."],
        ["Audits PHP et Audits web", "Configuration PHP et périmètres web.", "Moteurs inactifs. Aucun audit automatique."],
        ["Remédiation", "Suivi d’actions et d’échéances.", "Module métier à raccorder."],
        ["Rapports", "Export de posture PDF/Excel.", "Fonction d’export prête à partir des valeurs visibles."],
        ["Utilisateurs &amp; rôles", "Comptes et habilitations.", "Création des comptes côté serveur."],
        ["Paramètres", "Services et préférences d’affichage.", "Thème conservé sur l’appareil."],
    ], [32 * mm, 70 * mm, 68 * mm]), PageBreak()])

    story.extend(heading("06 · Utiliser la recherche"))
    story.extend([P("La recherche se trouve dans l’en-tête fixe. Sur ordinateur, placez le curseur dans le champ de recherche. Sur téléphone, touchez la loupe pour afficher ce champ sous l’en-tête."), *bullets([
        "Tapez « vulner » sans accent. La recherche propose « Vulnérabilités » même si la casse ou les accents diffèrent.",
        "Sélectionnez une rubrique ou appuyez sur Entrée pour ouvrir le premier résultat.",
        "Appuyez sur Échap, touchez la croix ou cliquez hors du panneau pour fermer la recherche.",
        "La recherche parcourt les noms des rubriques. Pour retrouver un serveur précis, il faudra disposer d’un inventaire connecté.",
    ]), P("Navigation latérale", "h2"), P("Sur ordinateur, utilisez le bouton à trois lignes pour replier ou déployer le menu. Le navigateur conserve ce choix. Sur téléphone, ce bouton ouvre le menu par-dessus la vue. Touchez la zone extérieure pour le fermer."), note("Raccourci", "Appuyez sur Ctrl + K sous Windows ou Linux, ou sur Commande + K sous macOS. Si le navigateur intercepte ce raccourci, utilisez la loupe ou le champ de recherche."), PageBreak()])

    story.extend(heading("07 · Produire un rapport PDF ou Excel"))
    story.append(P("Ouvrez « Rapports » dans la rubrique « Gouvernance ». Vérifiez la mention « Jeu de démonstration » ou « Source API » au-dessus des cinq indicateurs. L’aperçu du contenu reprend les valeurs qui serviront à l’export."))
    figure(4, "04-reports.png", "Rapports de posture. Vérifiez la source avant de choisir le PDF ou le classeur Excel.", [
        ("Rapports", "Ouvrir le centre des rapports depuis le menu."),
        ("Provenance", "Vérifier le badge de source et les valeurs de synthèse."),
        ("Export", "Choisir « Télécharger le PDF » ou « Télécharger le classeur »."),
    ])
    story.extend([P("Exporter en PDF", "h2"), *bullets([
        "Comparez la couverture et le nombre de constats avec ceux de la vue d’ensemble.",
        "Cliquer sur « Télécharger le PDF » et attendre le message de réussite.",
        "Le document inclut la posture synthétique, la date, l’emblème, un filigrane, les valeurs accessibles et une mention de données simulées si l’aperçu est actif.",
        "Ouvrir le PDF téléchargé et vérifier les métadonnées, les indicateurs et la provenance avant de le diffuser.",
    ]), P("Exporter en Excel", "h2"), *bullets([
        "Choisir « Télécharger le classeur ». Le fichier XLSX s’ouvre dans Excel ou un tableur compatible.",
        "Consultez les indicateurs dans « Synthèse », puis la répartition dans « Sévérité ». L’onglet « Notes &amp; méthode » précise l’origine des données.",
        "Sur la feuille « Synthèse », la mention « DÉMONSTRATION » signale un exemple simulé.",
    ]), note("Contrôle avant diffusion", "Les exports de posture ne sont pas un certificat d’audit. En mode démo, ne pas les présenter comme des résultats d’infrastructure ou des constats validés."), PageBreak()])

    story.extend(heading("08 · Thème, installation et mise à jour"))
    story.extend([
        P("Choisir le thème", "h2"),
        P("Sur la page de connexion ou dans l’en-tête, touchez le soleil pour passer au thème clair aux tons ivoire. Touchez la lune pour retrouver le thème sombre. Le navigateur mémorise ce choix sur l’appareil."),
        P("Installer l’application web progressive (PWA)", "h2"),
        *bullets([
            "Sélectionnez « Installer la PWA » sur la page de connexion ou « Installer l’app » dans la vue d’ensemble.",
            "Confirmez la demande du navigateur. Si une fenêtre d’aide apparaît, suivez les étapes indiquées. Sur iPhone ou iPad, ouvrez le menu Partager de Safari, puis choisissez « Sur l’écran d’accueil ».",
            "Pour rouvrir l’application, touchez son icône sur l’écran d’accueil ou dans votre liste d’applications.",
        ]),
        P("Appliquer une mise à jour obligatoire", "h2"),
        P("Lorsque le navigateur a téléchargé une nouvelle version, la fenêtre « Mise à jour requise » bloque la navigation. Cette étape concerne aussi la version ouverte dans un navigateur."),
        *bullets([
            "Sélectionnez « Mettre à jour maintenant » et attendez le rechargement automatique. Si un message d’erreur apparaît, réessayez avec le même bouton.",
            "Si un autre onglet a déjà activé la nouvelle version, sélectionnez « Recharger l’application ».",
            "Le thème et la préférence du menu latéral sont conservés. Si l’écran de connexion réapparaît, choisissez « Ouvrir l’aperçu public » pour reprendre la démonstration.",
        ]),
        note("Hors connexion", "Le navigateur peut rouvrir l’interface qu’il a conservée sur l’appareil. Pour accéder au service d’authentification ou aux données du serveur, rétablissez la connexion. Téléchargez les deux guides avant de partir hors ligne."),
        P("Se déconnecter", "h2"),
        P("Ouvrez le menu latéral et sélectionnez « Déconnexion » en bas du menu. En mode aperçu, vous revenez à l’écran de connexion. En mode connecté, l’application demande aussi au serveur de fermer la session."),
        PageBreak(),
    ])

    story.extend(heading("09 · Affichage mobile et tablette"))
    story.extend([P("L’interface s’adapte aux écrans étroits : menu latéral en tiroir, cartes d’indicateurs en grille réduite, graphiques empilés, champs de saisie adaptés aux claviers tactiles et panneau de recherche sous l’en-tête fixe."), P("Conseils d’usage sur téléphone", "h2"), *bullets([
        "Faire défiler le contenu verticalement; l’identité de la rubrique demeure dans l’en-tête fixe.",
        "Toucher le menu pour afficher les rubriques; sélectionner une vue ferme le tiroir.",
        "Utiliser la loupe pour retrouver un module, plutôt que faire défiler tout le menu.",
        "Les cartes de posture passent à deux colonnes; les graphiques se placent l’un sous l’autre.",
        "Les boutons et liens restent accessibles au toucher; privilégier le format PDF pour une lecture rapide et Excel pour explorer les feuilles.",
    ]), P("Accessibilité", "h2"), P("Les contrôles disposent de libellés ou de texte visible et peuvent être activés par clavier. En cas de difficulté, agrandir la page dans le navigateur et utiliser la navigation par clavier; signaler tout problème de contraste ou d’élément hors écran au porteur du projet."), PageBreak()])

    story.extend(heading("10 · Dépannage et sécurité"))
    story.append(data_table([
        ["Symptôme", "Cause probable", "Action"],
        ["API non connectée", "Le serveur d’authentification est inaccessible depuis la page publique.", "Choisir « Ouvrir l’aperçu public » ou demander l’adresse du site privé à votre administrateur."],
        ["Connexion refusée", "Identifiants incorrects, compte inactif ou service indisponible.", "Vérifier la saisie; contacter l’administrateur; ne pas essayer de comptes réels dans l’aperçu."],
        ["Tableau de bord vide", "Aucune donnée disponible côté serveur.", "Vérifier la source indiquée ou consulter l’aperçu public pour essayer les graphiques."],
        ["PDF/XLSX ne se télécharge pas", "Navigateur bloque les téléchargements ou script d’export interrompu.", "Autoriser les téléchargements pour le site et réessayer; vérifier l’espace disponible."],
        ["PWA non proposée", "Navigateur, HTTPS, manifeste ou service worker requis.", "Recharger le site en HTTPS ou suivre les instructions manuelles d’installation."],
        ["Menu/recherche difficile sur mobile", "Panneau ouvert ou viewport zoomé.", "Fermer avec ×, Échap ou le voile; recentrer la page et toucher le contrôle visé."],
    ], [47 * mm, 61 * mm, 62 * mm]))
    story.extend([Spacer(1, 10), P("Bonnes pratiques", "h2"), *bullets([
        "Ne jamais placer des mots de passe réels, clés API, adresses internes ou rapports sensibles dans l’aperçu public.",
        "Ne lancer aucun audit sur un domaine, serveur ou dépôt sans autorisation explicite du propriétaire.",
        "Vérifier le contexte de démonstration et la classification des exports avant partage.",
        "Dans un environnement privé, activer HTTPS, gérer les secrets hors du code, créer les comptes côté serveur et organiser sauvegardes et surveillance.",
    ]), PageBreak()])

    story.extend(heading("11 · Foire aux questions"))
    faqs = [
        ("Le site est-il déjà un système de production institutionnel ?", "Non. Il s’agit d’une proposition technique et d’un aperçu frontend. Le dépôt ne revendique pas d’homologation, d’accréditation ou de déploiement institutionnel."),
        ("Les statistiques visibles sont-elles réelles ?", "Non en mode aperçu. Elles sont explicitement étiquetées comme simulées. L’API actuelle renvoie un état vide."),
        ("La démonstration va-t-elle scanner une cible ?", "Non. Aucun scan n’est exécuté par le parcours public; les moteurs métiers restent à intégrer."),
        ("Puis-je créer mon compte depuis le login ?", "Non. L’inscription publique est désactivée. Dans un environnement API, l’administrateur crée le premier compte côté serveur."),
        ("La PWA fonctionne-t-elle complètement hors ligne ?", "L’interface visitée peut se rouvrir selon le cache; données et services backend restent dépendants du réseau."),
        ("À qui attribuer la conception et la propriété du projet ?", f"Le projet PHP-SHIELD RDC est porté par {AUTHOR}, présenté comme son fondateur ultime et propriétaire."),
        ("Où signaler une question sur le contenu ?", "Contacter le porteur du projet ou l’administrateur de l’environnement concerné en utilisant les canaux définis par l’organisation."),
    ]
    for q, a in faqs:
        story.extend([P(q, "h2"), P(a)])
    story.extend([Spacer(1, 10), note("Fin du manuel", f"PHP-SHIELD RDC · Manuel d’utilisation · Document 02 · {doc.edition_label}<br/><b>Fondateur ultime &amp; propriétaire du projet · {AUTHOR}</b>", colors.HexColor("#e8e3d2"), GOLD)])
    doc.build(story)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate PHP-SHIELD RDC institutional PDF documents.")
    parser.add_argument("--document", choices=("all", "presentation", "manual"), default="all")
    parser.add_argument("--require-screenshots", action="store_true", help="Require all four PNG screenshots for the manual edition.")
    args = parser.parse_args()
    if not EMBLEM.exists():
        raise FileNotFoundError(f"Project emblem is missing: {EMBLEM}")
    PUBLIC_DOCS.mkdir(parents=True, exist_ok=True)
    FINAL_DOCS.mkdir(parents=True, exist_ok=True)
    files = []
    if args.document in ("all", "presentation"):
        files.append(("PHP-SHIELD-RDC-Presentation-du-projet.pdf", add_project_document))
    if args.document in ("all", "manual"):
        required = ["01-login.png", "02-overview.png", "03-module.png", "04-reports.png"]
        missing = [name for name in required if not (SCREENSHOTS / name).exists()]
        if missing and args.require_screenshots:
            parser.error(f"Add genuine app screenshots under {SCREENSHOTS}: {', '.join(missing)}")
        files.append(("PHP-SHIELD-RDC-Manuel-d-utilisation.pdf", lambda target: add_manual_document(target, screenshots=not missing)))
    for name, builder in files:
        target = FINAL_DOCS / name
        builder(target)
        (PUBLIC_DOCS / name).write_bytes(target.read_bytes())
        print(f"Generated {target} ({target.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
