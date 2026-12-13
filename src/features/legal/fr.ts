/**
 * French versions of the Terms of Service and the Privacy Policy, for Canadian
 * clinics. Québec: the Charter of the French language (s. 55) requires a
 * contract of adhesion to be provided in French first; the Act respecting the
 * protection of personal information in the private sector (Law 25) requires a
 * published privacy policy and the contact details of the person in charge of
 * the protection of personal information. Review by Québec counsel advised.
 */
import type { LegalSection } from "@/components/marketing/legal-page";
import { PLANS } from "@/config/pricing";
import { PLAN_LIMITS } from "@/features/billing/entitlement";
import { siteConfig } from "@/config/site";

const FR_NAMES = { essential: "Essentiel", pro: "Clinique", group: "Groupe" } as const;
const email = siteConfig.contactEmail;
const name = siteConfig.name;

const operatorFr = siteConfig.legalEntity
  ? `${siteConfig.legalEntity.name.replace("(sole proprietor)", "(entreprise individuelle)")}, ${siteConfig.legalEntity.address.replace("Switzerland", "Suisse")}`
  : `${name}, canton de Fribourg, Suisse`;

/** "1490" → "1 490" with a no-break space, as written in Canadian French. */
const amount = (n: number) => n.toLocaleString("fr-CA").replace(/\s/g, " ");

export const LEGAL_UPDATED_FR = "11 décembre 2026";
export const TERMS_UPDATED_FR = "11 décembre 2026";

export const LEGAL_LABELS_FR = {
  eyebrow: "Renseignements juridiques",
  updated: (date: string) => `Dernière mise à jour : ${date}`,
  questions: "Pour toute question au sujet du présent document, écrivez-nous à",
};

export const TERMS_FR = {
  metaTitle: "Conditions d'utilisation",
  metaDescription: `Conditions applicables à l'abonnement ${name} : période d'essai, facturation, résiliation, remboursements et utilisation acceptable.`,
  title: "Conditions d'utilisation",
  intro: `Les présentes conditions constituent une entente entre vous (la clinique et ses utilisateurs) et ${name}. En commençant une période d'essai ou en souscrivant un abonnement, vous les acceptez.`,
  sections: [
    {
      title: "Qui nous sommes",
      body: [
        `${name} est exploité par ${operatorFr} (« nous »). Vous pouvez nous joindre à l'adresse ${email}.`,
        "Le service est destiné aux entreprises (cliniques dentaires, vétérinaires et médicales, et milieux de travail comparables). En commençant une période d'essai ou en souscrivant un abonnement, vous confirmez agir pour le compte d'une entreprise, et non à titre de consommateur.",
      ],
    },
    {
      title: "Le service",
      body: [
        `${name} est un logiciel en ligne qui aide les cliniques à organiser leurs fiches de données de sécurité (FDS), à en extraire le contenu au moyen d'une numérisation assistée par intelligence artificielle et à les rendre accessibles à leurs travailleurs au moyen d'un code QR.`,
        `${name} est un outil. Il ne fournit aucun conseil juridique, réglementaire ou en matière de sécurité, et son utilisation n'assure pas à elle seule la conformité d'un milieu de travail au SIMDUT ni à la réglementation provinciale en santé et sécurité du travail. Vous demeurez responsable de votre programme SIMDUT, de vos étiquettes, de la formation de vos travailleurs et de la vérification de chaque FDS avant de vous y fier. Aucun organisme public ne certifie ni n'approuve de logiciel à cet égard.`,
      ],
    },
    {
      title: "Comptes",
      body: [
        "Vous devez fournir des renseignements exacts et protéger l'adresse courriel utilisée pour vous connecter. La personne qui crée une clinique en est la propriétaire et peut inviter d'autres utilisateurs. Vous êtes responsable des activités effectuées au moyen des comptes de votre clinique et du lien QR que vous communiquez à votre équipe; vous pouvez le régénérer en tout temps.",
      ],
    },
    {
      title: "Période d'essai gratuite",
      body: [
        `Chaque nouvelle clinique peut bénéficier d'une seule période d'essai gratuite de ${siteConfig.trialDays} jours. Une carte de paiement valide est requise pour commencer l'essai; aucun montant n'est prélevé ce jour-là. L'essai comprend jusqu'à 15 FDS et un nombre limité de numérisations.`,
        "À moins que vous ne résiliiez avant la fin de l'essai, votre abonnement commence automatiquement à la fin de celui-ci, et le prix du forfait choisi est porté à votre carte, puis à chaque renouvellement. La page de paiement indique la date du premier prélèvement avant votre confirmation, et nous vous envoyons un rappel par courriel environ 7 jours avant la fin de l'essai. Vous pouvez résilier en tout temps pendant l'essai, à partir de la section Facturation de votre tableau de bord, sans frais.",
      ],
    },
    {
      title: "Forfaits, facturation et renouvellement",
      body: [
        [
          `Forfaits ${name} : ${PLANS.map((p) => `${FR_NAMES[p.id]}, pour un établissement situé au Canada ${p.monthlyCad} $ par mois ou ${amount(p.monthlyCad * 10)} $ par année, ailleurs ${p.monthly} $ US par mois ou ${amount(p.monthly * 10)} $ US par année, ${p.locations > 1 ? `pour un maximum de ${p.locations} établissements` : "par établissement"}`).join("; ")}. Le forfait Essentiel comprend jusqu'à ${PLAN_LIMITS.essential.maxSds} FDS et ${PLAN_LIMITS.essential.scansPerMonth} numérisations par mois. Les forfaits Clinique et Groupe comprennent un nombre illimité de FDS et de numérisations, selon une politique d'utilisation raisonnable visant les documents de vos propres établissements. Les fonctions de chaque forfait sont indiquées sur la page des tarifs. Vous pouvez changer de forfait en tout temps à partir de la section Facturation; Stripe calcule la différence au prorata.`,
        ],
        "Les prix sont exprimés en dollars canadiens pour un établissement situé au Canada et en dollars américains ailleurs. Ils excluent les taxes applicables, qui sont ajoutées à votre facture lorsque nous sommes tenus de les percevoir; toute autre taxe applicable à votre achat est à votre charge. L'abonnement est facturé d'avance et se renouvelle automatiquement à la fin de chaque période mensuelle ou annuelle, jusqu'à sa résiliation. Les paiements sont traités par Stripe; nous ne voyons ni ne conservons jamais le numéro complet de votre carte.",
        "Nous pouvons modifier nos prix moyennant un préavis d'au moins 30 jours transmis par courriel. Les nouveaux prix s'appliquent à compter de votre premier renouvellement suivant la fin du préavis. Si vous les refusez, vous pouvez résilier votre abonnement sans frais avant cette date.",
      ],
    },
    {
      title: "Résiliation et remboursements",
      body: [
        "Vous pouvez résilier en tout temps à partir de la section Facturation de votre tableau de bord. La résiliation prend effet à la fin de la période payée en cours; vous conservez un accès complet jusqu'à cette date, et aucun autre montant n'est prélevé.",
        "Les frais déjà payés ne sont pas remboursables, y compris pour une période partiellement utilisée, sauf lorsque la loi exige un remboursement. Si un montant vous a été facturé par erreur, communiquez avec nous dans les 30 jours, et nous rembourserons le montant facturé par erreur.",
        "À la fin d'un abonnement ou d'une période d'essai, votre bibliothèque est conservée et demeure consultable par les propriétaires et les administrateurs, mais l'ajout de nouvelles FDS requiert un forfait actif. L'accès QR de votre équipe demeure actif pendant 14 jours après la date de fin, puis est suspendu jusqu'à ce que vous choisissiez de nouveau un forfait; le balayage de l'affiche indique alors que l'accès est suspendu.",
        "Il vous incombe de maintenir l'accès de vos travailleurs aux fiches de données de sécurité, conformément à la réglementation applicable. Avant de résilier, ou avant la suspension de l'accès, assurez-vous que votre équipe dispose d'un autre moyen de les consulter.",
      ],
    },
    {
      title: "Utilisation acceptable",
      body: [
        [
          "Téléversez uniquement des fiches de données de sécurité, des étiquettes de produits et des documents connexes que vous avez le droit d'utiliser.",
          "Ne téléversez aucun renseignement sur des patients ni aucun autre renseignement de santé : le service n'est pas conçu pour les conserver.",
          "N'essayez pas d'accéder aux données d'autres cliniques, de perturber le service ou de le revendre sans notre accord écrit.",
          "L'utilisation raisonnable vise la numérisation des produits de votre propre établissement; la numérisation automatisée ou en masse pour le compte de tiers n'est pas comprise.",
        ],
      ],
    },
    {
      title: "Vos données",
      body: [
        "Les documents et les registres que vous ajoutez vous appartiennent. Nous les traitons uniquement pour fournir le service, comme le décrit notre politique de confidentialité. Vous pouvez en tout temps exporter vos données à partir de la page Facturation de votre compte, avec ou sans abonnement, et en demander la suppression en nous écrivant. Certains registres doivent être conservés longtemps par votre clinique en vertu de la réglementation qui s'applique à elle : exportez-les avant de fermer votre compte, car nous les supprimons dans les 30 jours suivant la fermeture.",
        "Les renseignements personnels que votre clinique nous confie, notamment ceux de ses travailleurs, nous sont communiqués à titre de mandataire, pour l'exécution du service. Nous nous engageons à les utiliser uniquement à cette fin ; à prendre les mesures de sécurité propres à en assurer la confidentialité ; à aviser sans délai la personne responsable de la protection des renseignements personnels de votre clinique de toute violation ou tentative de violation de ces obligations de confidentialité, y compris de tout incident de confidentialité ; à vous permettre d'effectuer toute vérification relative à cette confidentialité, notamment en vous remettant sur demande les renseignements et les documents qui la démontrent ; et à les détruire dans les 30 jours suivant la fermeture du compte de votre clinique, à l'exception des documents que la loi nous oblige à conserver.",
        "Pour exécuter le service, nous faisons appel aux fournisseurs nommés dans notre politique de confidentialité, dont certains sont situés à l'extérieur du Québec. Chacun est lié par une entente écrite qui limite l'usage des renseignements à l'exécution du service, impose des mesures de sécurité et prévoit l'avis de toute violation. Ces communications s'effectuent selon les mesures de protection retenues dans notre évaluation des facteurs relatifs à la vie privée, dont nous vous remettons un résumé sur demande. Nous mettons à jour la liste de ces fournisseurs dans notre politique de confidentialité avant tout changement.",
        "Le présent article constitue le contrat écrit prévu à l'article 18.3 et l'entente écrite prévue à l'article 17 de la Loi sur la protection des renseignements personnels dans le secteur privé.",
      ],
    },
    {
      title: "Extraction assistée par intelligence artificielle",
      body: [
        "La numérisation fait appel à l'intelligence artificielle pour lire les documents. Les résultats peuvent comporter des erreurs; c'est pourquoi chaque fiche est soumise à une validation, et aucune n'est diffusée à votre équipe avant d'avoir été confirmée par un propriétaire ou un administrateur. Vérifiez toujours les données extraites par rapport à la FDS originale.",
      ],
    },
    {
      title: "Disponibilité et modifications du service",
      body: [
        "Nous veillons à maintenir le service disponible et sécurisé, sans toutefois garantir un fonctionnement ininterrompu. Nous pouvons améliorer ou modifier des fonctionnalités; nous ne retirons aucune fonctionnalité essentielle payante pendant une période payée sans offrir un remboursement au prorata.",
      ],
    },
    {
      title: "Limitation de responsabilité",
      body: [
        `Dans la mesure permise par la loi, ${name} est fourni « tel quel », et notre responsabilité totale à l'égard de toute réclamation relative au service est limitée aux frais que vous avez payés au cours des 12 mois précédant la réclamation. Nous ne sommes pas responsables des pertes indirectes, y compris les amendes et sanctions réglementaires.`,
        "Ces limitations ne s'appliquent pas au préjudice matériel causé par une faute intentionnelle ou une faute lourde, ni au préjudice corporel ou moral (Code civil du Québec, art. 1474), ni dans tout autre cas où la loi interdit d'exclure ou de limiter la responsabilité.",
      ],
    },
    {
      title: "Résiliation par HazLedger",
      body: [
        "Nous pouvons suspendre ou fermer un compte qui contrevient aux présentes conditions, après avis lorsque cela est raisonnablement possible. Vous pouvez cesser d'utiliser le service en tout temps.",
      ],
    },
    {
      title: "Droit applicable et règlement des différends",
      body: [
        "Les présentes conditions sont régies par le droit suisse, à l'exclusion de ses règles de conflit de lois et de la Convention des Nations Unies sur les contrats de vente internationale de marchandises.",
        `Avant d'entreprendre toute procédure, écrivez-nous à ${email} afin que nous puissions tenter de régler le différend à l'amiable dans un délai de 30 jours. À défaut, les tribunaux compétents du canton de Fribourg (Suisse) ont compétence exclusive, sous réserve de toute disposition impérative contraire.`,
      ],
    },
    {
      title: "Dispositions générales",
      body: [
        [
          "Les présentes conditions et la politique de confidentialité, présentée par un lien sur le formulaire d'inscription, constituent l'intégralité de l'entente entre vous et nous au sujet du service.",
          "Si une disposition est jugée inapplicable, les autres dispositions demeurent en vigueur.",
          "Nous ne sommes pas responsables des retards ou des manquements attribuables à des événements indépendants de notre volonté (par exemple, une panne d'un fournisseur Internet ou d'hébergement).",
          "Vous ne pouvez céder votre compte sans notre consentement; nous pouvons céder les présentes conditions dans le cadre d'une réorganisation ou d'une vente de l'entreprise, moyennant un avis.",
          "Les avis sont transmis par courriel : les nôtres, à l'adresse du propriétaire de la clinique; les vôtres, à notre adresse de contact.",
          "Les présentes conditions sont offertes en français et en anglais. Aux cliniques situées au Québec, la version française est remise en premier; la version anglaise ne lie la clinique que si telle est sa volonté expresse.",
        ],
      ],
    },
    {
      title: "Modifications des présentes conditions",
      body: [
        "Nous pouvons mettre à jour les présentes conditions. Toute modification importante est communiquée par courriel aux propriétaires de clinique au moins 30 jours avant son entrée en vigueur. Si vous refusez une modification, vous pouvez résilier votre abonnement sans frais avant son entrée en vigueur; à défaut, les conditions mises à jour s'appliquent à compter de cette date.",
      ],
    },
  ] satisfies LegalSection[],
};

const privacyOfficer = siteConfig.legalEntity ? siteConfig.legalEntity.name.replace(" (sole proprietor)", "") : name;

export const PRIVACY_FR = {
  metaTitle: "Politique de confidentialité",
  metaDescription: `Renseignements personnels recueillis par ${name}, finalités, fournisseurs, hébergement, droits et responsable de la protection des renseignements personnels.`,
  title: "Politique de confidentialité",
  intro: `La présente politique explique comment ${name} traite les renseignements personnels lorsque vous utilisez notre site Web et notre service. Elle tient compte de la Loi sur la protection des renseignements personnels dans le secteur privé du Québec, de la Loi sur la protection des renseignements personnels et les documents électroniques (LPRPDE) et des lois sur la protection des renseignements personnels (Personal Information Protection Act) de la Colombie-Britannique et de l'Alberta.`,
  sections: [
    {
      title: "Responsable de la protection des renseignements personnels",
      body: [
        `Le traitement des renseignements personnels décrit dans la présente politique relève de ${operatorFr}.`,
        `Responsable de la protection des renseignements personnels : ${privacyOfficer}, à titre de personne ayant la plus haute autorité au sein de l'entreprise (Loi sur la protection des renseignements personnels dans le secteur privé, art. 3.1). Adresse courriel : ${email}.`,
      ],
    },
    {
      title: "Renseignements recueillis",
      body: [
        [
          "Données de compte : votre adresse courriel et, si vous vous connectez avec Google, votre nom et les renseignements de profil de base transmis par Google.",
          "Données de la clinique : nom de la clinique, pays, province ou État, type de pratique et rôles des membres de l'équipe.",
          "Registres de formation : nom des travailleurs formés, modules suivis, dates et signatures.",
          "Documents téléversés : FDS en format PDF, photos d'étiquettes et fiches qui en sont extraites.",
          "Commandes de fournitures : factures et confirmations de commande de vos fournisseurs, que vous téléversez ou transférez à la boîte de commandes de votre clinique. Elles peuvent indiquer le nom de l'employé qui a passé la commande.",
          "Données de facturation : forfait, statut de facturation, nom et adresse de facturation et, si vous le fournissez, votre numéro d'inscription à la TPS/TVH ou à la TVQ. Les renseignements de carte sont recueillis et conservés par Stripe, jamais par nous.",
          "Données techniques : journaux nécessaires au fonctionnement et à la sécurité du service (par exemple, l'adresse IP et l'heure des requêtes).",
        ],
        "Nous ne souhaitons recevoir aucun renseignement sur des patients ni aucun autre renseignement de santé; veuillez ne pas en téléverser.",
        "Ces renseignements sont recueillis directement auprès de vous, au moyen des formulaires du service et des documents que vous téléversez, ou automatiquement, au moyen des journaux techniques du service.",
      ],
    },
    {
      title: "Finalités",
      body: [
        [
          "Fournir le service : conserver votre bibliothèque de FDS, extraire le contenu de vos FDS et de vos factures de fournisseurs, tenir vos registres de formation, vous transmettre votre résumé hebdomadaire et afficher l'accès QR de votre équipe.",
          "Facturer votre abonnement et vous transmettre les courriels relatifs à votre compte et à votre facturation.",
          "Assurer la sécurité du service, prévenir les abus et corriger les problèmes.",
        ],
        "Nous ne vendons pas vos renseignements et n'utilisons pas vos documents pour entraîner des modèles d'intelligence artificielle.",
      ],
    },
    {
      title: "Renseignements sur vos travailleurs",
      body: [
        "Les renseignements sur vos travailleurs, comme leur nom dans les registres de formation, nous sont communiqués par votre clinique, qui en demeure responsable. Nous les traitons à titre de mandataire, conformément au contrat écrit que constituent nos conditions d'utilisation (art. 18.3), uniquement pour fournir le service à votre clinique, et nous les détruisons dans les 30 jours suivant la fermeture de son compte.",
      ],
    },
    {
      title: "Fournisseurs de services",
      body: [
        "Nous faisons appel à un nombre restreint de fournisseurs qui traitent des renseignements pour notre compte, en vertu de contrats qui en limitent l'utilisation :",
        [
          "Supabase : base de données, stockage de fichiers et connexion (hébergement aux États-Unis, région us-east-1).",
          "Vercel (États-Unis) : hébergement du site Web et de l'application, et statistiques de visite anonymes, sans témoins (Vercel Web Analytics).",
          "Stripe (États-Unis, avec des entités au Canada et en Irlande) : paiements, factures et calcul des taxes.",
          "Anthropic (États-Unis) : extraction par intelligence artificielle des FDS et des factures de fournisseurs que vous choisissez de traiter.",
          "Google (États-Unis) : connexion facultative avec un compte Google.",
          "Infomaniak (Suisse) : courriels liés au compte, comme les liens de connexion, résumé hebdomadaire et boîte aux lettres qui reçoit les commandes transférées à votre boîte de commandes.",
        ],
      ],
    },
    {
      title: "Hébergement et communication à l'extérieur du Québec",
      body: [
        "Nous sommes établis en Suisse, et les données de l'application sont hébergées aux États-Unis. Les renseignements que vous nous confiez sont donc communiqués à l'extérieur du Québec et du Canada. Avant toute communication à un fournisseur situé à l'extérieur du Québec, nous évaluons les facteurs relatifs à la vie privée, et chaque communication est encadrée par une entente écrite et par des mesures techniques, notamment le chiffrement en transit et au repos (art. 17).",
        "Avant de communiquer des renseignements personnels à l'extérieur du Québec, une entreprise québécoise doit procéder à une évaluation des facteurs relatifs à la vie privée (Loi sur la protection des renseignements personnels dans le secteur privé, art. 17). Nous vous fournissons sur demande les renseignements nécessaires à cette évaluation.",
      ],
    },
    {
      title: "Témoins",
      body: [
        "Nous utilisons uniquement les témoins nécessaires à votre connexion, à la sécurité du service et à la mémorisation de votre langue d'affichage. Nous n'utilisons aucun témoin publicitaire ni aucun témoin de suivi intersites. Pour compter les visites de notre site Web, nous utilisons Vercel Web Analytics, qui ne dépose aucun témoin et n'identifie pas les visiteurs.",
      ],
    },
    {
      title: "Sécurité",
      body: [
        "Les données sont chiffrées en transit (TLS) et au repos. Les registres et les fichiers de chaque clinique sont isolés par une sécurité au niveau des lignes, et seules les FDS validées sont affichées dans l'accès QR de l'équipe. Vous pouvez régénérer le lien QR de votre équipe en tout temps.",
        "Nous tenons un registre des incidents de confidentialité. Lorsqu'un incident présente un risque qu'un préjudice sérieux soit causé, nous en avisons avec diligence la Commission d'accès à l'information et les personnes concernées, et nous avisons sans délai les cliniques concernées lorsque l'incident touche des renseignements que nous détenons pour leur compte (art. 3.5 et 3.8).",
      ],
    },
    {
      title: "Conservation",
      body: [
        "Nous conservons vos données tant que le compte de votre clinique existe. À la suite d'une demande de suppression de compte, nous supprimons les données de votre clinique dans un délai de 30 jours, à l'exception des documents de facturation que nous devons conserver à des fins fiscales et comptables.",
      ],
    },
    {
      title: "Gouvernance et traitement des plaintes",
      body: [
        "Notre responsable de la protection des renseignements personnels approuve les présentes pratiques et veille à leur application. Seules les personnes qui en ont besoin dans l'exercice de leurs fonctions ont accès aux renseignements personnels; les renseignements sont conservés et détruits selon les règles de la section « Conservation ».",
        `Toute plainte relative à la protection de vos renseignements personnels peut être adressée par écrit à notre responsable, à l'adresse ${email}. Nous en accusons réception dans un délai de 5 jours ouvrables et transmettons une réponse écrite et motivée dans un délai de 30 jours (art. 3.2).`,
      ],
    },
    {
      title: "Vos droits",
      body: [
        "Vous pouvez accéder à vos renseignements personnels, les faire rectifier, en obtenir une copie dans un format technologique structuré et couramment utilisé, retirer votre consentement ou en demander la suppression en écrivant à notre responsable de la protection des renseignements personnels. Nous répondons dans un délai de 30 jours. Les personnes propriétaires ou administratrices d'une clinique peuvent aussi exporter en tout temps les données de la clinique à partir de la page Facturation du compte, en fichiers CSV accompagnés des FDS originales.",
        "Si notre réponse ne vous satisfait pas, vous pouvez porter plainte auprès de la Commission d'accès à l'information du Québec, du Commissariat à la protection de la vie privée du Canada, de l'Office of the Information and Privacy Commissioner de la Colombie-Britannique ou de l'Office of the Information and Privacy Commissioner de l'Alberta, selon le cas. Certains de nos fournisseurs sont situés hors du Canada : pour obtenir de l'information écrite sur la façon dont ils traitent les renseignements personnels, ou pour toute question à ce sujet, écrivez à notre responsable de la protection des renseignements personnels (loi de l'Alberta, art. 13.1). Lorsqu'un incident touchant des renseignements recueillis en Alberta présente un risque réel de préjudice important, nous en avisons aussi le commissaire à l'information et à la protection de la vie privée de l'Alberta (art. 34.1).",
      ],
    },
    {
      title: "Modifications",
      body: ["Nous publions toute mise à jour sur cette page et avisons par courriel les propriétaires de clinique de toute modification importante."],
    },
  ] satisfies LegalSection[],
};
