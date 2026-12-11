/**
 * Text of the team pages (invitations, members, locations), in English and
 * in Québec French. Kept beside the feature; usable on server and client.
 */

export type TeamLocale = "en" | "fr";

const en = {
  metaTitle: "Team and locations",
  title: "Team and locations",
  intro: "Invite the colleagues who manage safety with you. Each one signs in with their own email and can do everything you can, except remove the owner.",
  membersTitle: "People with access",
  you: "you",
  roles: { owner: "Owner", admin: "Administrator", member: "Read only" } as Record<string, string>,
  remove: "Remove",
  leave: "Leave this clinic",
  confirmRemove: (email: string) => `Remove ${email}? They lose access to this clinic right away.`,
  inviteTitle: "Invite a colleague",
  inviteHelp: "They receive an email with a link valid for 14 days. They must sign in with this same email address.",
  emailLabel: "Work email",
  emailPlaceholder: "name@clinic.com",
  send: "Send the invitation",
  pendingTitle: "Invitations waiting",
  pendingNone: "No invitation waiting.",
  expires: (date: string) => `expires ${date}`,
  copyLink: "Copy the link",
  copied: "Link copied",
  cancel: "Cancel",
  editorsOnly: "Only the owner or an administrator can manage the team.",
  locationsTitle: "Your locations",
  locationsHelp: "Each location has its own SDS library, QR poster, training records and subscription.",
  current: "current",
  switchTo: "Open",
  addLocation: "Add a location",
  sent: (email: string) => `Invitation sent to ${email}.`,
  sentNoMail: (email: string) => `Invitation created for ${email}. Email is not set up: copy the link below and send it yourself.`,
  errors: {
    invalidEmail: "Enter a valid email address.",
    alreadyMember: "This person already has access to this clinic.",
    alreadyInvited: "An invitation is already waiting for this email. Cancel it to send a new one.",
    yourself: "That's your own email address.",
    tooMany: "This clinic has reached 25 people. Remove someone first.",
    failed: "Something went wrong. Try again.",
    ownerStays: "The owner can't be removed.",
  },
  accept: {
    metaTitle: "Join a clinic",
    title: (clinic: string) => `Join ${clinic} on HazLedger`,
    body: (inviter: string) => `${inviter} invited you to manage chemical safety with them.`,
    signInAs: (email: string) => `Sign in with ${email} to accept.`,
    signIn: "Sign in to accept",
    wrongEmail: (invited: string, current: string) =>
      `This invitation is for ${invited}, but you are signed in as ${current}. Sign out, then sign in with ${invited}.`,
    signOut: "Sign out",
    join: "Join the clinic",
    invalid: "This invitation link is no longer valid: it was already used, cancelled, or it expired. Ask for a new one.",
    pendingOnOnboarding: "You have an invitation",
    pendingOnOnboardingBody: "Your colleagues already use HazLedger. Join their clinic instead of creating a new one.",
    open: "Open the invitation",
  },
  switcherLabel: "Location",
  email: {
    subject: (clinic: string) => `Join ${clinic} on HazLedger`,
    lines: (inviter: string, clinic: string) => [
      `${inviter} invited you to ${clinic} on HazLedger, where the practice keeps its safety data sheets, its team QR poster and its training records.`,
      "Open this link and sign in with this email address to accept (valid 14 days):",
    ],
    ignore: "If you weren't expecting this, you can ignore this email.",
  },
};

export type TeamMessages = typeof en;

const fr: TeamMessages = {
  metaTitle: "Équipe et établissements",
  title: "Équipe et établissements",
  intro: "Invitez les collègues qui gèrent la sécurité avec vous. Chacun se connecte avec sa propre adresse courriel et peut tout faire comme vous, sauf retirer le propriétaire.",
  membersTitle: "Personnes ayant accès",
  you: "vous",
  roles: { owner: "Propriétaire", admin: "Administrateur", member: "Lecture seule" },
  remove: "Retirer",
  leave: "Quitter cette clinique",
  confirmRemove: (email) => `Retirer ${email}? Cette personne perd immédiatement l'accès à la clinique.`,
  inviteTitle: "Inviter un collègue",
  inviteHelp: "La personne reçoit un courriel avec un lien valide 14 jours. Elle doit se connecter avec cette même adresse courriel.",
  emailLabel: "Courriel professionnel",
  emailPlaceholder: "nom@clinique.ca",
  send: "Envoyer l'invitation",
  pendingTitle: "Invitations en attente",
  pendingNone: "Aucune invitation en attente.",
  expires: (date) => `expire le ${date}`,
  copyLink: "Copier le lien",
  copied: "Lien copié",
  cancel: "Annuler",
  editorsOnly: "Seuls le propriétaire et les administrateurs peuvent gérer l'équipe.",
  locationsTitle: "Vos établissements",
  locationsHelp: "Chaque établissement a sa propre bibliothèque de FDS, son affiche QR, son registre de formation et son abonnement.",
  current: "actuel",
  switchTo: "Ouvrir",
  addLocation: "Ajouter un établissement",
  sent: (email) => `Invitation envoyée à ${email}.`,
  sentNoMail: (email) => `Invitation créée pour ${email}. L'envoi de courriels n'est pas configuré : copiez le lien ci-dessous et envoyez-le vous-même.`,
  errors: {
    invalidEmail: "Entrez une adresse courriel valide.",
    alreadyMember: "Cette personne a déjà accès à la clinique.",
    alreadyInvited: "Une invitation attend déjà cette adresse. Annulez-la pour en envoyer une nouvelle.",
    yourself: "C'est votre propre adresse courriel.",
    tooMany: "La clinique compte déjà 25 personnes. Retirez-en une d'abord.",
    failed: "Une erreur est survenue. Réessayez.",
    ownerStays: "Le propriétaire ne peut pas être retiré.",
  },
  accept: {
    metaTitle: "Rejoindre une clinique",
    title: (clinic) => `Rejoindre ${clinic} sur HazLedger`,
    body: (inviter) => `${inviter} vous invite à gérer la sécurité des produits dangereux avec son équipe.`,
    signInAs: (email) => `Connectez-vous avec ${email} pour accepter.`,
    signIn: "Se connecter pour accepter",
    wrongEmail: (invited, current) =>
      `Cette invitation est destinée à ${invited}, mais vous êtes connecté avec ${current}. Déconnectez-vous, puis connectez-vous avec ${invited}.`,
    signOut: "Se déconnecter",
    join: "Rejoindre la clinique",
    invalid: "Ce lien d'invitation n'est plus valide : il a déjà servi, a été annulé ou a expiré. Demandez-en un nouveau.",
    pendingOnOnboarding: "Vous avez une invitation",
    pendingOnOnboardingBody: "Vos collègues utilisent déjà HazLedger. Rejoignez leur clinique plutôt que d'en créer une nouvelle.",
    open: "Ouvrir l'invitation",
  },
  switcherLabel: "Établissement",
  email: {
    subject: (clinic) => `Rejoindre ${clinic} sur HazLedger`,
    lines: (inviter, clinic) => [
      `${inviter} vous invite à rejoindre ${clinic} sur HazLedger, où la clinique tient ses fiches de données de sécurité, son affiche QR et son registre de formation.`,
      "Ouvrez ce lien et connectez-vous avec cette adresse courriel pour accepter (valide 14 jours) :",
    ],
    ignore: "Si vous n'attendiez pas ce message, vous pouvez l'ignorer.",
  },
};

export function teamMessages(locale: TeamLocale): TeamMessages {
  return locale === "fr" ? fr : en;
}
