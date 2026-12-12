/**
 * French text of the WHMIS readiness rules (SIMDUT), for Canadian clinics
 * that use HazLedger in French. Same rules, same ids and versions as
 * ./whmis-rules.ts: only the wording is translated. Québec rules follow the
 * terms of the Règlement sur l'information concernant les produits dangereux
 * (RLRQ, c. S-2.1, r. 8.1), checked against its French text on WHMIS_REVIEWED_ON.
 *
 * When a rule's English text changes (and its version is bumped), update its
 * French text here: tests/whmis-fr.test.ts fails while a rule has no French
 * text or a manual rule lacks its question or fix.
 */

import type { Citation, Rule } from "./rules.ts";
import type { WhmisProvince } from "./whmis-rules.ts";
import { MORE_NOTES, MORE_RULES_FR, MORE_SOURCES_FR } from "./whmis-rules-more.ts";

export type RuleTextFr = { title: string; requirement: string; question?: string; fix?: string };

const PRINT_LABELS = "Imprimez des étiquettes du lieu de travail à partir de la page Étiquettes et apposez-les.";
const REPLACE_LABEL = "Remplacez toute étiquette illisible ou manquante par une étiquette du lieu de travail imprimée à partir de HazLedger.";
const NEXT_SESSION = "Couvrez les sujets manquants lors de votre prochaine séance et inscrivez-la à la page Formation.";
const BUY_SDS = {
  title: "Une FDS au dossier pour chaque produit dangereux acheté",
};

export const WHMIS_RULES_FR: Record<WhmisProvince, Record<string, RuleTextFr>> = {
  ON: {
    full_sds_each_product: {
      title: "Une FDS du fournisseur pour chaque produit dangereux reçu",
      requirement:
        "L'employeur obtient la fiche de données de sécurité du fournisseur pour chaque produit dangereux reçu pour être utilisé, stocké ou manipulé au lieu de travail.",
    },
    ordered_chemicals_have_sds: {
      ...BUY_SDS,
      requirement:
        "Chaque produit dangereux reçu d'un fournisseur doit avoir sa FDS du fournisseur. HazLedger compare vos commandes importées avec votre bibliothèque de FDS.",
    },
    sds_reviewed: {
      title: "Chaque FDS est confirmée et accessible aux travailleurs",
      requirement:
        "Des copies des FDS à jour sont mises à la disposition de tous les travailleurs et sont facilement accessibles à ceux qui peuvent être exposés au produit. Une FDS encore en attente de vérification n'apparaît pas dans l'accès d'équipe.",
    },
    team_access: {
      title: "Les travailleurs accèdent aux FDS à chaque quart de travail par le code QR de l'équipe",
      requirement:
        "Les FDS sont facilement accessibles aux travailleurs qui peuvent être exposés. Les fournir en format électronique satisfait à cette exigence.",
    },
    on_sds_committee: {
      title: "FDS accessibles au comité mixte ou au délégué à la santé et à la sécurité",
      requirement:
        "Des copies des FDS sont mises à la disposition du comité mixte sur la santé et la sécurité ou du délégué à la santé et à la sécurité, qui est consulté sur la meilleure façon de les rendre accessibles.",
      question:
        "Votre comité mixte ou votre délégué à la santé et à la sécurité a-t-il accès aux FDS, et l'avez-vous consulté sur la façon dont le personnel y accède (le code QR de l'équipe)?",
      fix: "Communiquez le code QR de l'équipe à votre comité ou à votre délégué et notez ses commentaires sur l'accès aux FDS.",
    },
    on_updated_sds: {
      title: "FDS mises à jour dès que possible après de nouvelles données",
      requirement:
        "L'employeur met à jour la FDS du fournisseur dès que possible après que des nouvelles données importantes sur le produit sont fournies par le fournisseur ou deviennent autrement disponibles.",
      question:
        "Lorsqu'un fournisseur envoie une nouvelle version d'une FDS, est-elle numérisée immédiatement dans HazLedger pour remplacer l'ancienne?",
      fix: "Numérisez chaque FDS révisée dès sa réception; HazLedger archive la version précédente.",
    },
    on_supplier_labels: {
      title: "Les étiquettes du fournisseur sont présentes, intactes et lisibles",
      requirement:
        "Chaque contenant reçu d'un fournisseur porte une étiquette du fournisseur, qui n'est pas modifiée tant qu'il reste du produit. Une étiquette illisible ou enlevée est remplacée par une étiquette du fournisseur ou du lieu de travail.",
      question: "Chaque produit reçu d'un fournisseur porte-t-il son étiquette du fournisseur, intacte et lisible?",
      fix: REPLACE_LABEL,
    },
    on_workplace_labels: {
      title: "Les produits transvasés portent une étiquette du lieu de travail",
      requirement:
        "Un produit transvasé d'un contenant du fournisseur dans un autre contenant porte une étiquette du lieu de travail, sauf un contenant portatif sous le contrôle exclusif du travailleur qui l'a rempli et utilisé pendant ce quart de travail, ou destiné à un usage immédiat.",
      question:
        "Chaque vaporisateur, contenant de dilution ou de transvasement porte-t-il une étiquette du lieu de travail (sauf s'il est vidé par le même travailleur pendant le même quart)?",
      fix: PRINT_LABELS,
    },
    initial_training: {
      title: "Chaque travailleur exposé a reçu les directives et la formation SIMDUT",
      requirement:
        "Un travailleur exposé ou susceptible d'être exposé à un produit dangereux reçoit les directives et la formation prescrites, et y participe.",
    },
    new_hazard_training: {
      title: "Les travailleurs sont informés des dangers de chaque nouveau produit",
      requirement:
        "L'employeur informe les travailleurs exposés des renseignements sur les dangers reçus du fournisseur et leur donne des directives sur l'étiquette, la FDS et les méthodes de travail sécuritaires du produit.",
    },
    on_training_content: {
      title: "Les directives couvrent chaque sujet exigé",
      requirement:
        "Les travailleurs reçoivent des directives sur le contenu et l'objet des étiquettes et des FDS, les méthodes d'utilisation, de stockage, de manipulation et d'élimination sécuritaires, les méthodes relatives aux émissions fugitives et les mesures d'urgence.",
      question:
        "Votre formation a-t-elle couvert : la lecture des étiquettes et des FDS, l'utilisation, le stockage, la manipulation et l'élimination sécuritaires, les émissions fugitives et les mesures d'urgence?",
      fix: NEXT_SESSION,
    },
    on_training_review: {
      title: "Formation revue au moins une fois par année avec le comité ou le délégué",
      requirement:
        "Le programme de directives et de formation est élaboré en consultation avec le comité mixte ou le délégué à la santé et à la sécurité, et revu avec lui au moins une fois par année, ou plus souvent si les circonstances changent.",
      question:
        "Au cours des 12 derniers mois, avez-vous revu la formation SIMDUT de vos travailleurs avec votre comité mixte ou votre délégué à la santé et à la sécurité (ou vous-même, si vous n'avez ni l'un ni l'autre)?",
      fix: "Tenez la revue annuelle, notez la date et les participants, puis confirmez ici.",
    },
  },
  BC: {
    full_sds_each_product: {
      title: "Une FDS du fournisseur pour chaque produit dangereux acquis",
      requirement: "L'employeur obtient une FDS du fournisseur pour chaque produit dangereux acquis pour être utilisé au lieu de travail.",
    },
    ordered_chemicals_have_sds: {
      ...BUY_SDS,
      requirement:
        "Chaque produit dangereux acquis doit avoir sa FDS du fournisseur. HazLedger compare vos commandes importées avec votre bibliothèque de FDS.",
    },
    sds_three_years: {
      title: "Aucune FDS du fournisseur de plus de 3 ans sans mise à jour",
      requirement:
        "Lorsqu'une FDS du fournisseur a 3 ans, l'employeur obtient une FDS à jour auprès du fournisseur, sauf si celui-ci confirme par écrit qu'elle est inchangée ou s'il n'est pas possible de l'obtenir. Dans ce cas, l'employeur ajoute à la FDS existante toute nouvelle donnée importante dont il a connaissance.",
    },
    sds_reviewed: {
      title: "Chaque FDS est confirmée et facilement accessible",
      requirement:
        "Une copie de la FDS est facilement accessible aux travailleurs qui peuvent être exposés au produit. Une FDS encore en attente de vérification n'apparaît pas dans l'accès d'équipe.",
    },
    team_access: {
      title: "Les travailleurs accèdent aux FDS en tout temps par le code QR de l'équipe",
      requirement:
        "Facilement accessible signifie présente à un endroit approprié, sur papier ou en copie électronique accessible au travailleur en tout temps.",
    },
    bc_sds_committee: {
      title: "FDS accessibles au comité mixte ou au représentant des travailleurs",
      requirement:
        "Les FDS sont facilement accessibles au comité mixte ou au représentant des travailleurs en santé et sécurité, qui est consulté sur la façon de les rendre accessibles.",
      question:
        "Votre comité mixte ou votre représentant des travailleurs a-t-il accès aux FDS, et l'avez-vous consulté sur la façon dont le personnel y accède (le code QR de l'équipe)?",
      fix: "Communiquez le code QR de l'équipe à votre comité ou à votre représentant et notez ses commentaires.",
    },
    bc_supplier_labels: {
      title: "Les étiquettes du fournisseur sont présentes, intactes et lisibles",
      requirement:
        "Chaque contenant d'un produit dangereux reçu porte une étiquette du fournisseur, qui n'est ni enlevée ni modifiée tant qu'il reste du produit. Une étiquette illisible ou manquante est remplacée.",
      question: "Chaque produit reçu d'un fournisseur porte-t-il son étiquette du fournisseur, intacte et lisible?",
      fix: REPLACE_LABEL,
    },
    bc_workplace_labels: {
      title: "Les produits transvasés portent une étiquette du lieu de travail",
      requirement:
        "Un contenant dans lequel un produit dangereux est transvasé porte une étiquette du lieu de travail, sauf un contenant portatif rempli directement à partir d'un contenant étiqueté pour l'usage d'un seul travailleur pendant le même quart de travail.",
      question:
        "Chaque vaporisateur, contenant de dilution ou de transvasement porte-t-il une étiquette du lieu de travail (sauf s'il est utilisé par le même travailleur pendant le même quart)?",
      fix: PRINT_LABELS,
    },
    initial_training: {
      title: "Chaque travailleur a reçu l'éducation et la formation SIMDUT",
      requirement:
        "Les travailleurs reçoivent l'éducation SIMDUT générale et une formation propre au lieu de travail sur les produits qu'ils utilisent, y compris les méthodes de travail sécuritaires et les mesures d'urgence.",
    },
    new_hazard_training: {
      title: "Les travailleurs sont informés des dangers de chaque nouveau produit",
      requirement:
        "L'employeur transmet les renseignements sur les dangers des produits que les travailleurs manipulent et les forme aux méthodes de travail sécuritaires qui s'y rapportent.",
    },
    bc_training_content: {
      title: "La formation couvre chaque sujet exigé",
      requirement:
        "La formation couvre le contenu des étiquettes et des FDS, les méthodes d'utilisation, de stockage, de manipulation et d'élimination sécuritaires, et les mesures d'urgence propres au lieu de travail.",
      question:
        "Votre formation a-t-elle couvert : la lecture des étiquettes et des FDS, l'utilisation, le stockage, la manipulation et l'élimination sécuritaires de vos produits, et vos mesures d'urgence?",
      fix: NEXT_SESSION,
    },
    bc_eyewash: {
      title: "Installations de lavage d'urgence dans l'aire de travail",
      requirement:
        "Des installations de lavage d'urgence appropriées sont fournies dans l'aire de travail lorsque les yeux ou la peau d'un travailleur peuvent être exposés à des matières nocives ou corrosives, ou à des matières susceptibles de brûler ou d'irriter. L'équipement suit le risque : pour un produit corrosif, une douche oculaire à eau tempérée et à débit continu d'au moins 15 minutes, à 5 secondes de marche et à 6 m au plus; pour un irritant, une douche oculaire à eau tempérée et à débit continu ou, pour un irritant léger, un moyen efficace de rincer les yeux. L'eau est potable, ou une solution saline isotonique dans un appareil portatif.",
      question:
        "Pour chacun de ces produits, la douche oculaire qu'exige le risque est-elle installée dans l'aire de travail, avec de l'eau potable ou une solution saline?",
      fix: "Évaluez le risque de chaque produit (tableau 5-2), installez la douche oculaire qu'exige le tableau 5-3 dans l'aire de travail, puis confirmez ici.",
    },
    bc_program_review: {
      title: "Programme SIMDUT revu au moins une fois par année",
      requirement:
        "Le programme SIMDUT, y compris l'éducation et la formation des travailleurs, est revu au moins une fois par année, ou plus souvent si les conditions de travail ou les renseignements sur les dangers changent.",
      question: "Au cours des 12 derniers mois, avez-vous revu votre programme SIMDUT et votre formation?",
      fix: "Tenez la revue annuelle, notez la date et les participants, puis confirmez ici.",
    },
  },
  QC: {
    full_sds_each_product: {
      title: "Une FDS pour chaque produit dangereux présent sur le lieu de travail",
      requirement:
        "L'employeur conserve une fiche de données de sécurité pour chaque produit dangereux présent sur le lieu de travail, aussi longtemps que le produit y est présent.",
    },
    ordered_chemicals_have_sds: {
      ...BUY_SDS,
      requirement:
        "Chaque produit dangereux apporté sur le lieu de travail doit avoir sa FDS. HazLedger compare vos commandes importées avec votre bibliothèque de FDS.",
    },
    sds_reviewed: {
      title: "Chaque FDS est confirmée et conservée à un endroit connu des travailleurs",
      requirement:
        "La FDS est conservée à un endroit connu des travailleurs. Une FDS encore en attente de vérification n'apparaît pas dans l'accès d'équipe.",
    },
    team_access: {
      title: "Les travailleurs accèdent aux FDS par le code QR de l'équipe",
      requirement:
        "La FDS peut être conservée sur support informatique, à condition qu'elle soit facilement lisible et rapidement accessible sur papier pour tout travailleur susceptible d'être exposé.",
    },
    qc_paper_copy: {
      title: "Une copie papier de toute FDS peut être imprimée rapidement",
      requirement: "Une FDS conservée sur support informatique est rapidement accessible sur papier pour tout travailleur susceptible d'être exposé au produit.",
      question: "Tout travailleur peut-il obtenir rapidement une copie imprimée d'une FDS, à partir d'une imprimante sur place ou d'un cartable imprimé?",
      fix: "Gardez une imprimante accessible depuis la page QR de l'équipe, ou imprimez le cartable de FDS à partir du rapport d'inspection.",
    },
    qc_updated_sds: {
      title: "FDS mises à jour dans les 90 jours d'une nouvelle donnée, travailleurs avisés",
      requirement:
        "Dès qu'il a connaissance d'une nouvelle donnée importante, l'employeur transmet un avis aux travailleurs et au comité de santé et de sécurité dans les plus brefs délais, et met à jour la FDS dans les 90 jours.",
      question:
        "Lorsqu'un fournisseur envoie une nouvelle version d'une FDS, est-elle numérisée dans HazLedger dans les 90 jours, et les travailleurs sont-ils avisés du changement?",
      fix: "Numérisez chaque FDS révisée dès sa réception et avisez votre équipe; HazLedger archive la version précédente.",
    },
    qc_labels_intact: {
      title: "Les étiquettes sont intactes, lisibles et remplacées immédiatement",
      requirement:
        "Une étiquette ne peut être enlevée, modifiée ou altérée tant que le produit demeure dans son contenant d'origine. Une étiquette perdue, détruite ou devenue illisible est remplacée immédiatement par une étiquette au même contenu. Une étiquette est mise à jour dans les 180 jours d'une nouvelle donnée importante.",
      question: "Chaque étiquette est-elle intacte et lisible, et toute étiquette endommagée est-elle remplacée immédiatement?",
      fix: REPLACE_LABEL,
    },
    qc_workplace_labels: {
      title: "Les produits transvidés portent une étiquette",
      requirement:
        "Le contenant dans lequel un produit dangereux est transvidé porte une étiquette de même nature, sauf un contenant portatif rempli à partir d'un contenant étiqueté, portant le nom du produit, sous la responsabilité du travailleur qui l'a rempli et utilisé exclusivement et entièrement pendant son quart de travail.",
      question:
        "Chaque vaporisateur, contenant de dilution ou de transvidage porte-t-il une étiquette (ou, s'il est entièrement utilisé par le même travailleur pendant le même quart, le nom du produit)?",
      fix: PRINT_LABELS,
    },
    qc_french: {
      title: "Étiquettes et FDS en français",
      requirement:
        "Les étiquettes, affiches et fiches de données de sécurité des produits dangereux sont en français. Une traduction peut accompagner le texte français, mais ne peut l'emporter sur celui-ci.",
      question: "Chaque étiquette et chaque FDS de votre lieu de travail est-elle disponible en français?",
      fix: "Demandez à votre fournisseur la FDS et l'étiquette en français, puis numérisez la version française dans HazLedger.",
    },
    initial_training: {
      title: "Chaque travailleur est formé selon le programme de formation et d'information",
      requirement:
        "Tout nouveau travailleur, et tout travailleur qui exerce une nouvelle tâche liée à un produit dangereux, reçoit la formation et l'information prévues au programme de formation et d'information de l'employeur.",
    },
    new_hazard_training: {
      title: "Formation avant l'utilisation de tout nouveau produit dangereux",
      requirement:
        "Les travailleurs sont formés avant d'utiliser un nouveau produit dangereux, et de nouveau lorsqu'une nouvelle donnée importante exige la modification d'une étiquette ou d'une FDS.",
    },
    qc_training_content: {
      title: "La formation couvre chaque sujet exigé",
      requirement:
        "Le programme couvre la nature et la signification des renseignements figurant sur les étiquettes et les FDS, les dangers de chaque produit, l'utilisation, la manutention, le stockage, l'entreposage et l'élimination sécuritaires, les émissions fugitives le cas échéant, la procédure d'urgence, ainsi que l'emplacement des FDS, la manière d'y accéder et de les obtenir sur papier.",
      question:
        "Votre formation a-t-elle couvert : les étiquettes et les FDS, les dangers de chaque produit, l'utilisation et l'élimination sécuritaires, la procédure d'urgence, et la manière d'accéder aux FDS et de les imprimer?",
      fix: NEXT_SESSION,
    },
    qc_eyewash: {
      title: "Douche oculaire ou douche de secours à portée immédiate",
      requirement:
        "Des douches oculaires ou des douches de secours sont mises à la disposition des travailleurs lorsqu'une matière corrosive ou une autre matière dangereuse est susceptible de causer rapidement des dommages graves ou irréversibles à la peau ou aux yeux, ou qu'une matière toxique est susceptible d'être rapidement absorbée par la peau ou les yeux. Elles sont clairement identifiées, d'accès facile, à la portée immédiate des travailleurs exposés et alimentées en eau tiède si elles ont été installées ou modifiées à compter du 2 août 2002.",
      question:
        "Pour chacun de ces produits, une douche oculaire ou une douche de secours est-elle clairement identifiée, d'accès facile et à la portée immédiate des travailleurs exposés?",
      fix: "Installez une douche oculaire ou une douche de secours à la portée immédiate de chaque poste où ces produits sont utilisés, identifiez-la clairement, puis confirmez ici.",
    },
    qc_rinsing: {
      title: "Équipement de rinçage des yeux et de lavage de la peau près du poste",
      requirement:
        "Lorsque des produits présentent d'autres dangers pour les yeux ou la peau, des équipements pour le rinçage des yeux ou le lavage de la peau, tels une douche portable, un rince-yeux ou toute autre pièce de robinetterie, sont mis à la disposition des travailleurs aux environs de leur poste, suivant la nature des dangers.",
      question: "Un équipement pour rincer les yeux ou laver la peau se trouve-t-il aux environs du poste où ces produits sont utilisés?",
      fix: "Mettez un rince-yeux ou un équipement de rinçage adéquat aux environs du poste où ces produits sont utilisés, puis confirmez ici.",
    },
    qc_program_update: {
      title: "Programme de formation et d'information mis à jour chaque année",
      requirement:
        "Le programme de formation et d'information est établi par le comité de santé et de sécurité ou, en l'absence de comité, par l'employeur après consultation des travailleurs. Il est mis à jour annuellement, et dès qu'un nouveau produit dangereux est présent ou que les méthodes de travail, les risques d'exposition ou la procédure d'urgence changent.",
      question:
        "Au cours des 12 derniers mois, avez-vous mis à jour votre programme de formation et d'information SIMDUT, avec votre comité de santé et de sécurité ou après consultation de vos travailleurs?",
      fix: "Mettez à jour le programme avec votre comité ou après consultation de vos travailleurs, notez la date, puis confirmez ici.",
    },
  },
  AB: {
    full_sds_each_product: {
      title: "Une FDS du fournisseur pour chaque produit dangereux acquis",
      requirement:
        "L'employeur qui acquiert un produit dangereux pour l'utiliser sur un lieu de travail obtient la fiche de données de sécurité du fournisseur. Un produit peut être entreposé sans elle pendant au plus 120 jours, si l'employeur cherche activement à l'obtenir.",
    },
    ordered_chemicals_have_sds: {
      ...BUY_SDS,
      requirement:
        "Chaque produit dangereux acquis doit avoir sa FDS du fournisseur. HazLedger compare vos commandes importées avec votre bibliothèque de FDS.",
    },
    sds_reviewed: {
      title: "Chaque FDS est confirmée et facilement accessible sur le lieu de travail",
      requirement:
        "La FDS est facilement accessible sur le lieu de travail aux travailleurs susceptibles d'être exposés au produit. Une FDS encore en attente de vérification n'apparaît pas dans l'accès d'équipe.",
    },
    team_access: {
      title: "Les travailleurs accèdent aux FDS sur le lieu de travail par le code QR de l'équipe",
      requirement:
        "Les FDS sont facilement accessibles sur le lieu de travail aux travailleurs susceptibles d'être exposés. Assurez-vous qu'à chaque quart, un téléphone ou un appareil partagé permet d'ouvrir la page QR de l'équipe.",
    },
    ab_sds_committee: {
      title: "FDS accessibles au comité mixte ou au représentant en santé et sécurité",
      requirement:
        "Les FDS sont facilement accessibles au comité mixte de santé et de sécurité ou au représentant en santé et sécurité, s'il y en a un.",
      question: "Votre comité mixte ou votre représentant en santé et sécurité a-t-il accès aux FDS (le code QR de l'équipe)?",
      fix: "Communiquez le code QR de l'équipe à votre comité ou à votre représentant.",
    },
    ab_current_sds: {
      title: "FDS à jour, mises à jour dans les 90 jours d'une nouvelle donnée",
      requirement:
        "La FDS reçue à l'achat est la version la plus récente. Lorsque le fournisseur transmet une nouvelle donnée importante, l'employeur met la FDS à jour dès que raisonnablement possible et au plus tard dans les 90 jours.",
      question:
        "Lorsqu'un fournisseur envoie une nouvelle version d'une FDS, est-elle numérisée dans HazLedger dans les 90 jours pour remplacer l'ancienne?",
      fix: "Numérisez chaque FDS révisée dès sa réception; HazLedger archive la version précédente.",
    },
    ab_supplier_labels: {
      title: "Chaque contenant porte une étiquette du fournisseur ou du lieu de travail, intacte et lisible",
      requirement:
        "Chaque produit dangereux ou son contenant porte une étiquette du fournisseur ou une étiquette du lieu de travail. L'étiquette du fournisseur n'est ni enlevée ni modifiée tant qu'il reste du produit dans le contenant, et une étiquette illisible, enlevée ou détachée est remplacée immédiatement.",
      question: "Chaque produit dangereux porte-t-il une étiquette du fournisseur ou du lieu de travail, intacte et lisible?",
      fix: REPLACE_LABEL,
    },
    ab_workplace_labels: {
      title: "Les produits transvidés portent une étiquette du lieu de travail",
      requirement:
        "Le contenant dans lequel un produit dangereux est transvidé porte une étiquette du lieu de travail, sauf un contenant portatif rempli directement à partir d'un contenant étiqueté lorsque tout le produit est requis pour un usage immédiat, reste sous le contrôle du travailleur qui l'a rempli et n'est utilisé que par lui, pendant ce quart seulement, et que son contenu est clairement identifié.",
      question:
        "Chaque vaporisateur, contenant de dilution ou de transvidage porte-t-il une étiquette du lieu de travail (sauf s'il est entièrement utilisé par le même travailleur pendant le même quart, avec son contenu clairement identifié)?",
      fix: PRINT_LABELS,
    },
    ab_hazardous_waste: {
      title: "Déchets dangereux identifiés et travailleurs informés",
      requirement:
        "Les déchets dangereux produits sur le lieu de travail (par exemple fixateur usé, désinfectant usé ou produit périmé) sont entreposés et manipulés de façon sécuritaire, avec un moyen d'identification approprié et des instructions aux travailleurs sur leur manipulation sécuritaire.",
      question: "Vos déchets dangereux sont-ils clairement identifiés, et les travailleurs savent-ils comment les manipuler de façon sécuritaire?",
      fix: "Étiquetez chaque contenant de déchets et ajoutez leur manipulation à votre prochaine séance de formation.",
    },
    initial_training: {
      title: "Chaque travailleur qui travaille avec ou près d'un produit dangereux est formé",
      requirement:
        "L'employeur veille à ce que chaque travailleur qui travaille avec ou près d'un produit dangereux soit formé sur les étiquettes, les FDS et les procédures propres aux produits du lieu de travail.",
    },
    new_hazard_training: {
      title: "Formation sur les procédures de chaque nouveau produit dangereux",
      requirement:
        "La formation couvre les procédures d'entreposage, d'utilisation et de manipulation sécuritaires de chaque produit dangereux avec lequel ou près duquel le travailleur travaille; un nouveau produit exige donc une formation sur celui-ci.",
    },
    ab_training_content: {
      title: "La formation couvre chaque sujet exigé",
      requirement:
        "La formation couvre le contenu, le but et la signification des étiquettes du fournisseur et du lieu de travail et des FDS, les procédures d'entreposage, d'utilisation et de manipulation sécuritaires des produits, les procédures en cas d'émissions fugitives et les procédures en cas d'urgence.",
      question:
        "Votre formation a-t-elle couvert : la lecture des étiquettes et des FDS, l'entreposage, l'utilisation et la manipulation sécuritaires de vos produits, les fuites et déversements (émissions fugitives) et la procédure d'urgence?",
      fix: NEXT_SESSION,
    },
    ab_procedures_consulted: {
      title: "Procédures élaborées avec le comité ou le représentant",
      requirement:
        "L'employeur élabore et met en œuvre les procédures d'entreposage, d'utilisation, de manipulation, d'émissions fugitives et d'urgence en consultation avec le comité mixte de santé et de sécurité ou le représentant en santé et sécurité, s'il y en a un.",
      question:
        "Vos procédures SIMDUT (entreposage, utilisation, déversements, urgences) ont-elles été élaborées avec votre comité mixte ou votre représentant en santé et sécurité?",
      fix: "Revoyez vos procédures avec votre comité ou votre représentant, notez la date, puis confirmez ici.",
    },
    ab_eyewash: {
      title: "Accès immédiat à un équipement de lavage d'urgence",
      requirement:
        "Là où des produits chimiques nocifs pour les yeux ou la peau sont utilisés, les travailleurs ont un accès immédiat, sur le lieu de travail, à des bains, douches, rince-yeux d'urgence ou autre équipement adapté au niveau d'exposition possible.",
      question:
        "Pour chacun de ces produits, les travailleurs ont-ils un accès immédiat à un rince-yeux ou à un autre équipement de lavage adapté à l'exposition?",
      fix: "Installez un rince-yeux ou un équipement de lavage adapté aux produits à portée immédiate, puis confirmez ici.",
    },
  },
  ...MORE_RULES_FR,
};

export const WHMIS_NOTES_FR: Record<WhmisProvince, string> = {
  ON: "L'Ontario ne fixe aucune durée de validité pour une FDS : l'employeur la met à jour dès que possible après de nouvelles données importantes.",
  BC: "La Colombie-Britannique exige une FDS à jour lorsqu'une FDS du fournisseur a 3 ans, sauf si le fournisseur confirme par écrit qu'elle est inchangée.",
  QC: "Le Québec ne fixe aucune durée de validité pour une FDS : l'employeur la met à jour dans les 90 jours d'une nouvelle donnée importante.",
  AB: "L'Alberta ne fixe aucune durée de validité pour une FDS : elle doit être la version la plus récente à l'achat, et est mise à jour dans les 90 jours d'une nouvelle donnée importante.",
  ...(Object.fromEntries(Object.entries(MORE_NOTES).map(([p, n]) => [p, n.fr])) as Record<keyof typeof MORE_NOTES, string>),
};

export const WHMIS_SOURCES_FR: Record<WhmisProvince, { label: string; url: string }[]> = {
  ON: [
    { label: "Loi sur la santé et la sécurité au travail, L.R.O. 1990, chap. O.1", url: "https://www.ontario.ca/laws/statute/90o01" },
    { label: "R.R.O. 1990, Règl. 860 (SIMDUT)", url: "https://www.ontario.ca/laws/regulation/900860" },
  ],
  BC: [
    {
      label: "Occupational Health and Safety Regulation (C.-B.), partie 5",
      url: "https://www.worksafebc.com/en/law-policy/occupational-health-safety/searchable-ohs-regulation/ohs-regulation/part-05-chemical-and-biological-substances",
    },
  ],
  QC: [
    { label: "Loi sur la santé et la sécurité du travail, RLRQ, c. S-2.1", url: "https://www.legisquebec.gouv.qc.ca/fr/document/cs/S-2.1" },
    {
      label: "Règlement sur l'information concernant les produits dangereux, RLRQ, c. S-2.1, r. 8.1",
      url: "https://www.legisquebec.gouv.qc.ca/fr/document/cr/S-2.1,%20r.%208.1",
    },
    {
      label: "Règlement sur la santé et la sécurité du travail, RLRQ, c. S-2.1, r. 13",
      url: "https://www.legisquebec.gouv.qc.ca/fr/document/cr/S-2.1,%20r.%2013",
    },
  ],
  AB: [
    {
      label: "Occupational Health and Safety Code (Alberta), Alta Reg 191/2021, partie 29 (SIMDUT)",
      url: "https://search-ohs-laws.alberta.ca/legislation/occupational-health-and-safety-code/part-29-workplace-hazardous-materials-information-system-whmis/",
    },
    {
      label: "Occupational Health and Safety Code (Alberta), partie 4, art. 24 (lavage d'urgence)",
      url: "https://search-ohs-laws.alberta.ca/legislation/occupational-health-and-safety-code/part-4-chemical-hazards-biological-hazards-and-harmful-substances/",
    },
  ],
  ...MORE_SOURCES_FR,
};

/** A citation as a French reader expects it: RLRQ, LSST (Ont.), art., and the French text of Québec law. */
export function citationFr(c: Citation): Citation {
  const ref = c.ref
    .replace(/^OHSA \(Ont\.\) /, "LSST (Ont.) ")
    .replace(/^O\. Reg\. 860 /, "Règl. 860 (Ont.) ")
    .replace(/^BC OHS Reg\. /, "OHS Reg. (C.-B.) ")
    .replace(/^Alberta OHS Code /, "OHS Code (Alb.) ")
    .replace(/^Man\. Reg\. /, "Règl. du Man. ")
    .replace(/^N\.S\. Reg\. /, "Règl. de la N.-É. ")
    .replace(/^N\.B\. Reg\. /, "Règl. du N.-B. ")
    .replace(/^NLR /, "Règl. de T.-N.-L. ")
    .replace(/^P\.E\.I\. WHMIS Regs/, "Règl. SIMDUT (Î.-P.-É.)")
    .replace(/^Y\.O\.I\.C\. /, "Décret du Yn ")
    .replace(/^CQLR c ([A-Z]-?[\d.]+)(?:, r ([\d.]+))?/, (_m, ch: string, r?: string) => `RLRQ, c. ${ch}${r ? `, r. ${r}` : ""}`)
    .replace(/\bs\. /g, "art. ");
  const url = c.url.replace("legisquebec.gouv.qc.ca/en/", "legisquebec.gouv.qc.ca/fr/");
  return { ref, url };
}

/** The province's rules with their French text (same ids and versions, so answers carry over). */
export function rulesInFrench(rules: readonly Rule[], province: WhmisProvince): Rule[] {
  const texts = WHMIS_RULES_FR[province];
  return rules.map((rule) => {
    const fr = texts[rule.id];
    if (!fr) return rule;
    const citations = rule.citations.map(citationFr);
    if (rule.kind === "manual") {
      return { ...rule, title: fr.title, requirement: fr.requirement, question: fr.question ?? rule.question, fix: fr.fix ?? rule.fix, citations };
    }
    return { ...rule, title: fr.title, requirement: fr.requirement, citations };
  });
}
