/* La Caverne de Micka — configuration PayPal (publique, lisible par tous : aucun secret ici).
 *
 * clientId : le « Client ID » de l'application PayPal (mode Live) du compte marchand de la boutique.
 *   - laissé vide ("") : le site reste en mode démonstration (paiement simulé) ;
 *   - renseigné : la page de paiement affiche les boutons PayPal officiels et les paiements
 *     vont directement sur le compte PayPal du marchand (montant en EUR, capture immédiate).
 *
 * Pour obtenir le Client ID : https://developer.paypal.com → Apps & Credentials → Live →
 *   Create App (« La Caverne de Micka ») → copier le Client ID (PAS le Secret).
 */
window.CAVERNE_PAYPAL = { clientId: "" };
