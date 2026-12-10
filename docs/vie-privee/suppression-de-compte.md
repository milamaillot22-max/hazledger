# Procédure de suppression d'un compte de clinique

Version 1.0, 10 décembre 2026. Responsable : la personne responsable de la protection des renseignements personnels.

Cette procédure applique l'engagement des Conditions d'utilisation et de la Politique de confidentialité : à la suite d'une demande de suppression, les données de la clinique sont supprimées dans un délai de 30 jours, sauf les documents de facturation conservés à des fins fiscales et comptables. Elle réalise la mesure A5 de l'évaluation des facteurs relatifs à la vie privée (EFVP).

## 1. Réception de la demande

1. La demande arrive par courriel à l'adresse de contact.
2. Vérifier qu'elle vient d'une personne propriétaire de la clinique, depuis l'adresse courriel de son compte. Sinon, répondre que seule une personne propriétaire peut la faire.
3. Accuser réception dans les 5 jours ouvrables et indiquer la date limite de suppression (date de réception plus 30 jours).
4. Rappeler à la clinique d'exporter ses données et d'assurer à son personnel un autre accès aux FDS avant la suppression (obligation SIMDUT ou OSHA de l'employeur).

## 2. Préparation

1. Résilier l'abonnement dans Stripe s'il est encore actif. Les factures et paiements restent chez Stripe.
2. Lancer l'inventaire, qui ne supprime rien :

   ```bash
   node --env-file=.env.local scripts/delete-clinic.ts <id-de-la-clinique>
   ```

3. Vérifier que le nom et les nombres affichés correspondent à la clinique qui a fait la demande.

## 3. Suppression

Cette étape est irréversible.

```bash
node --env-file=.env.local scripts/delete-clinic.ts <id-de-la-clinique> --confirm "<nom exact de la clinique>"
```

Le script supprime, dans cet ordre :

1. les fichiers de la clinique (FDS, photos d'étiquettes, documents de commandes) ;
2. toutes les lignes de la base de données liées à la clinique ;
3. les comptes de connexion des membres qui n'appartiennent à aucune autre clinique.

Il vérifie ensuite qu'aucune ligne ni aucun fichier ne subsiste, puis affiche la ligne à inscrire au registre. Les sauvegardes automatiques de Supabase s'effacent selon leur cycle de rotation, dans le délai prévu à son DPA.

## 4. Registre et confirmation

1. Inscrire au registre des suppressions : date de la demande, date de suppression, identifiant de la clinique, nombre de fichiers et de comptes supprimés. Le registre ne contient aucun nom de personne.
2. Confirmer la suppression par courriel à la personne propriétaire.

## 5. Contrôle

Chaque année, lors de la révision de l'EFVP, vérifier dans le registre que chaque demande a été traitée en moins de 30 jours.
