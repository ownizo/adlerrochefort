/*
 * Adler & Rochefort — online travel insurance quote & buy (API restored December 2026, replacing the HelloSafe widget).
 * Prices come from HelloSafe Atlas through /api/travel/quote (signed server
 * side); "Choose" mints a tracked subscription link through /api/travel/link
 * and opens the HelloSafe checkout for that offer in a window on the same page
 * (iframe, embed=1), where the traveller enters their details and pays.
 * Copy for each language is built in below (I18N); a page may still override it with
 * <script type="application/json" id="ar-tq-i18n">.
 * Events: GA4 (travel_quote_shown, travel_offer_click, begin_checkout, hellosafe_sale_confirmed, purchase) and the
 * CRM comparator funnel (quote_viewed, offer_clicked, sale_confirmed → admin.adlerrochefort.com/api/site-track).
 * Without a live key the API answers NOT_LIVE and the page points to the
 * trip-details form instead. data-intent / data-sports preset the form on landing pages. ?preview=<token> lets the team test the sandbox.
 */
(function () {
  'use strict';
  var I18N = {"de": {"intents": [["forTourism", "Urlaub / Einzelreise"], ["annual", "Jahresreiseversicherung"], ["cruise", "Kreuzfahrt"], ["digitalNomad", "Digitale Nomaden / Remote Work"], ["expat", "Auslandsaufenthalt (1 Jahr)"], ["studyInternship", "Studium oder Praktikum"], ["groupTravel", "Gruppenreise"], ["cancellation", "Nur Reiserücktritt"], ["schengenArea", "Schengen-Visumantrag"], ["aupair", "Au-pair"], ["whv", "Working-Holiday-Visum"]], "f": {"intent": "Reiseart", "residence": "Wohnsitzland", "dest": "Reiseziele", "destPh": "Land eingeben und Enter drücken", "schengen": "+ Schengen-Raum hinzufügen", "start": "Abreise", "end": "Rückreise", "count": "Reisende", "ages": "Alter jedes Reisenden", "ageOf": "Alter von Reisendem {n}", "agePh": "Alter", "remove": "Entfernen", "cancel": "Reiserücktritt hinzufügen", "tripPrice": "Gesamtreisepreis (€)", "tripPricePh": "Für die ganze Gruppe", "sports": "Winter- oder Extremsport", "submit": "Meine Preise ansehen", "loading": "Versicherer werden verglichen…", "writeUs": "Reisedaten hinterlassen", "sandbox": "Testmodus: Beispieldaten, keine echten Preise.", "found": "{n} Angebote für Ihre Reise", "sortBy": "Sortieren", "sortCover": "Bester Krankenschutz zuerst", "sortPrice": "Niedrigster Preis zuerst", "from": "ab", "total": "gesamt, alle Reisenden", "underwritten": "Versicherer: {insurer}", "choose": "Diesen Tarif wählen", "opening": "Sicheres Formular wird geöffnet…", "ipid": "Produktinformationsblatt (IPID)", "terms": "Versicherungsbedingungen", "disclosure": "Sie schließen ab und zahlen im sicheren Formular von HelloSafe (ORIAS 21008038), das diese Policen vertreibt. Der im Angebot genannte Versicherer zeichnet die Police. Adler & Rochefort stellt nur diesen Vergleich bereit, ist für diese Policen nicht als Vermittler tätig und erhält von HelloSafe eine Vergütung."}, "err": {"generic": "Die Preisberechnung ist gerade nicht verfügbar. Bitte versuchen Sie es gleich noch einmal.", "NOT_LIVE": "Online-Preise sind hier in Kürze verfügbar. Hinterlassen Sie unten Ihre Reisedaten, wir benachrichtigen Sie per E-Mail.", "NO_OFFERS": "Für diese Reise gibt es noch kein Online-Angebot. Hinterlassen Sie unten Ihre Reisedaten, wir benachrichtigen Sie per E-Mail, sobald eines verfügbar ist.", "NO_DESTINATIONS": "Mindestens ein Reiseziel hinzufügen.", "NO_TRAVELLERS": "Alter jedes Reisenden eingeben.", "BAD_DATES": "Bitte Daten prüfen: Die Rückreise muss am oder nach dem Abreisetag liegen.", "START_IN_PAST": "Das Abreisedatum darf nicht in der Vergangenheit liegen.", "CANCELLATION_NEEDS_TRIP_PRICE": "Für den Reiserücktritt den Gesamtreisepreis eingeben.", "QUOTA_EXCEEDED": "Die Online-Preisberechnung hat ihr Tageslimit erreicht. Bitte versuchen Sie es morgen erneut oder hinterlassen Sie unten Ihre Reisedaten.", "RATE_LIMITED": "Zu viele gleichzeitige Suchen. Bitte in einigen Sekunden erneut versuchen."}, "st": {"perDay": " / Tag", "trip_price": "Bis zum Reisepreis", "studies_amount": "Bis zu den Studiengebühren", "included": "Inklusive", "unlimited": "Unbegrenzt", "actual_costs": "Tatsächliche Kosten", "return_ticket": "Rückreiseticket", "many_reasons": "Gelistete Gründe", "any_justified_reason": "Jeder begründete Anlass", "see_conditions": "Siehe Bedingungen", "not_available": "Nicht gedeckt"}, "g": {"hospitalFeesAbroad": "Behandlungskosten im Ausland", "expatMedicalFees": "Behandlungskosten im Ausland", "expatHospitalFees": "Behandlungskosten im Ausland", "repatriationAssistance": "Rücktransport", "rapatriationAssistance": "Rücktransport", "expatRepatriation": "Rücktransport", "cancelTrip": "Reiserücktritt", "privateRC": "Privathaftpflicht", "privateLiability": "Privathaftpflicht", "expatCivilLiability": "Privathaftpflicht", "suitcaseInsurance": "Gepäck", "assistance247": "24/7-Assistance"}}, "dk": {"intents": [["forTourism", "Ferie / enkeltrejse"], ["annual", "Årsrejseforsikring"], ["schengenArea", "Ansøgning om Schengenvisum"], ["digitalNomad", "Digital nomade / fjernarbejde"], ["expat", "Udstationering (1 år)"], ["studyInternship", "Studier eller praktik"], ["cruise", "Krydstogt"], ["aupair", "Au pair"], ["whv", "Working holiday-visum"], ["groupTravel", "Grupperejse"], ["cancellation", "Kun afbestilling"]], "f": {"intent": "Rejsetype", "residence": "Bopælsland", "dest": "Rejsemål", "destPh": "Skriv et land og tryk Enter", "schengen": "+ Tilføj Schengenområdet", "start": "Afrejse", "end": "Hjemrejse", "count": "Rejsende", "ages": "Alder på hver rejsende", "ageOf": "Alder på rejsende {n}", "agePh": "Alder", "remove": "Fjern", "cancel": "Tilføj afbestillingsdækning", "tripPrice": "Rejsens samlede pris (€)", "tripPricePh": "For hele selskabet", "sports": "Vinter- eller ekstremsport", "submit": "Se mine priser", "loading": "Sammenligner selskaber…", "writeUs": "Efterlad rejseoplysninger", "sandbox": "Testtilstand: eksempeldata, ikke rigtige priser.", "found": "{n} tilbud til din rejse", "sortBy": "Sortér", "sortCover": "Bedste sygdomsdækning først", "sortPrice": "Laveste pris først", "from": "fra", "total": "i alt, alle rejsende", "underwritten": "Forsikringsselskab: {insurer}", "choose": "Vælg denne forsikring", "opening": "Åbner den sikre formular…", "ipid": "Produktark (IPID)", "terms": "Forsikringsbetingelser", "disclosure": "Du gennemfører købet og betaler i den sikre formular hos HelloSafe (ORIAS 21008038), som sælger disse forsikringer. Selskabet i hvert tilbud tegner policen. Adler & Rochefort leverer kun sammenligningen, formidler ikke disse forsikringer og modtager et vederlag fra HelloSafe."}, "err": {"generic": "Prisberegningen er ikke tilgængelig lige nu. Prøv igen om lidt.", "NOT_LIVE": "Onlinepriser bliver snart tilgængelige her. Efterlad dine rejseoplysninger nedenfor, så giver vi besked på e-mail.", "NO_OFFERS": "Der er endnu intet onlinetilbud til denne rejse. Efterlad oplysningerne nedenfor, så giver vi besked på e-mail.", "NO_DESTINATIONS": "Tilføj mindst ét rejsemål.", "NO_TRAVELLERS": "Angiv alder på hver rejsende.", "BAD_DATES": "Tjek datoerne: hjemrejsen skal være samme dag som afrejsen eller senere.", "START_IN_PAST": "Afrejsedatoen kan ikke ligge i fortiden.", "CANCELLATION_NEEDS_TRIP_PRICE": "Angiv rejsens samlede pris for at tilføje afbestilling.", "QUOTA_EXCEEDED": "Onlineprisberegningen har nået dagens grænse. Prøv igen i morgen, eller efterlad rejseoplysningerne nedenfor.", "RATE_LIMITED": "For mange søgninger på én gang. Prøv igen om et par sekunder."}, "st": {"perDay": " / dag", "trip_price": "Op til rejsens pris", "studies_amount": "Op til studieafgiften", "included": "Inkluderet", "unlimited": "Ubegrænset", "actual_costs": "Faktiske udgifter", "return_ticket": "Returbillet", "many_reasons": "Listede årsager", "any_justified_reason": "Enhver begrundet årsag", "see_conditions": "Se betingelser", "not_available": "Ikke dækket"}, "g": {"hospitalFeesAbroad": "Sygdomsudgifter i udlandet", "expatMedicalFees": "Sygdomsudgifter i udlandet", "expatHospitalFees": "Sygdomsudgifter i udlandet", "repatriationAssistance": "Hjemtransport", "rapatriationAssistance": "Hjemtransport", "expatRepatriation": "Hjemtransport", "cancelTrip": "Afbestilling", "privateRC": "Ansvar", "privateLiability": "Ansvar", "expatCivilLiability": "Ansvar", "suitcaseInsurance": "Bagage", "assistance247": "Assistance døgnet rundt"}}, "en": {"intents": [["forTourism", "Holiday / single trip"], ["annual", "Annual multi-trip"], ["cruise", "Cruise"], ["digitalNomad", "Digital nomad / remote work"], ["expat", "Expatriation (1 year)"], ["studyInternship", "Studies or internship"], ["groupTravel", "Group trip"], ["cancellation", "Cancellation cover only"], ["schengenArea", "Schengen visa application"], ["aupair", "Au pair"], ["whv", "Working holiday visa"]], "f": {"intent": "Type of trip", "residence": "Country of residence", "dest": "Destinations", "destPh": "Type a country and press Enter", "schengen": "+ Add the Schengen area", "start": "Departure", "end": "Return", "count": "Travellers", "ages": "Age of each traveller", "ageOf": "Age of traveller {n}", "agePh": "Age", "remove": "Remove", "cancel": "Add trip cancellation cover", "tripPrice": "Total trip price (€)", "tripPricePh": "For the whole party", "sports": "Winter or extreme sports", "submit": "See my prices", "loading": "Comparing insurers…", "writeUs": "Leave your trip details", "sandbox": "Test mode: sample data, not real prices.", "found": "{n} offers for your trip", "sortBy": "Sort", "sortCover": "Best medical cover first", "sortPrice": "Lowest price first", "from": "from", "total": "total, all travellers", "underwritten": "Underwritten by {insurer}", "choose": "Choose this plan", "opening": "Opening the secure form…", "ipid": "Product information (IPID)", "terms": "Policy terms", "disclosure": "You buy and pay on the secure form of HelloSafe (ORIAS 21008038), which distributes these policies. The insurer named on each offer underwrites the policy. Adler & Rochefort only provides this comparison, does not act as mediator for these policies and receives a fee from HelloSafe."}, "err": {"generic": "Pricing is not available right now. Please try again in a moment.", "NOT_LIVE": "Online prices will be available here shortly. Leave your trip details below and we will let you know by email.", "NO_OFFERS": "No online offer matches this trip yet. Leave your trip details below and we will let you know by email if one becomes available.", "NO_DESTINATIONS": "Add at least one destination.", "NO_TRAVELLERS": "Enter the age of each traveller.", "BAD_DATES": "Check the dates: the return must be on or after the departure.", "START_IN_PAST": "The departure date cannot be in the past.", "CANCELLATION_NEEDS_TRIP_PRICE": "Enter the total trip price to add cancellation cover.", "QUOTA_EXCEEDED": "Online pricing has reached its limit for today. Please try again tomorrow, or leave your trip details below.", "RATE_LIMITED": "Too many searches at once. Please try again in a few seconds."}, "st": {"perDay": " / day", "trip_price": "Up to the trip price", "studies_amount": "Up to the tuition fees", "included": "Included", "unlimited": "Unlimited", "actual_costs": "Actual costs", "return_ticket": "Return ticket", "many_reasons": "Listed reasons", "any_justified_reason": "Any justified reason", "see_conditions": "See terms", "not_available": "Not covered"}, "g": {"hospitalFeesAbroad": "Medical expenses abroad", "expatMedicalFees": "Medical expenses abroad", "expatHospitalFees": "Medical expenses abroad", "repatriationAssistance": "Repatriation", "rapatriationAssistance": "Repatriation", "expatRepatriation": "Repatriation", "cancelTrip": "Trip cancellation", "privateRC": "Personal liability", "privateLiability": "Personal liability", "expatCivilLiability": "Personal liability", "suitcaseInsurance": "Baggage", "assistance247": "24/7 assistance"}}, "es": {"intents": [["forTourism", "Vacaciones / viaje único"], ["annual", "Anual multiviaje"], ["schengenArea", "Solicitud de visado Schengen"], ["digitalNomad", "Nómada digital / trabajo en remoto"], ["expat", "Expatriación (1 año)"], ["studyInternship", "Estudios o prácticas"], ["cruise", "Crucero"], ["aupair", "Au pair"], ["whv", "Visado working holiday"], ["groupTravel", "Viaje en grupo"], ["cancellation", "Solo cancelación"]], "f": {"intent": "Tipo de viaje", "residence": "País de residencia", "dest": "Destinos", "destPh": "Escriba un país y pulse Enter", "schengen": "+ Añadir el espacio Schengen", "start": "Salida", "end": "Regreso", "count": "Viajeros", "ages": "Edad de cada viajero", "ageOf": "Edad del viajero {n}", "agePh": "Edad", "remove": "Quitar", "cancel": "Añadir cobertura de cancelación", "tripPrice": "Precio total del viaje (€)", "tripPricePh": "Para todo el grupo", "sports": "Deportes de invierno o de riesgo", "submit": "Ver mis precios", "loading": "Comparando aseguradoras…", "writeUs": "Dejar los datos del viaje", "sandbox": "Modo de prueba: datos de ejemplo, no son precios reales.", "found": "{n} ofertas para su viaje", "sortBy": "Ordenar", "sortCover": "Mejor cobertura médica primero", "sortPrice": "Precio más bajo primero", "from": "desde", "total": "total, todos los viajeros", "underwritten": "Aseguradora: {insurer}", "choose": "Elegir este plan", "opening": "Abriendo el formulario seguro…", "ipid": "Información del producto (IPID)", "terms": "Condiciones de la póliza", "disclosure": "Termina la compra y paga en el formulario seguro de HelloSafe (ORIAS 21008038), que comercializa estas pólizas. La aseguradora indicada en cada oferta suscribe la póliza. Adler & Rochefort solo ofrece esta comparación, no actúa como mediador en estas pólizas y recibe una remuneración de HelloSafe."}, "err": {"generic": "La tarificación no está disponible en este momento. Inténtelo de nuevo en unos instantes.", "NOT_LIVE": "Los precios online estarán disponibles aquí en breve. Deje abajo los datos del viaje y le avisaremos por email.", "NO_OFFERS": "Todavía no hay oferta online para este viaje. Deje abajo los datos del viaje y le avisaremos por email si la hay.", "NO_DESTINATIONS": "Añada al menos un destino.", "NO_TRAVELLERS": "Indique la edad de cada viajero.", "BAD_DATES": "Revise las fechas: el regreso debe ser igual o posterior a la salida.", "START_IN_PAST": "La fecha de salida no puede estar en el pasado.", "CANCELLATION_NEEDS_TRIP_PRICE": "Indique el precio total del viaje para añadir la cancelación.", "QUOTA_EXCEEDED": "La tarificación online ha alcanzado su límite diario. Inténtelo mañana o deje abajo los datos del viaje.", "RATE_LIMITED": "Demasiadas búsquedas a la vez. Inténtelo de nuevo en unos segundos."}, "st": {"perDay": " / día", "trip_price": "Hasta el precio del viaje", "studies_amount": "Hasta la matrícula", "included": "Incluido", "unlimited": "Ilimitado", "actual_costs": "Gastos reales", "return_ticket": "Billete de vuelta", "many_reasons": "Causas listadas", "any_justified_reason": "Cualquier causa justificada", "see_conditions": "Ver condiciones", "not_available": "No cubierto"}, "g": {"hospitalFeesAbroad": "Gastos médicos en el extranjero", "expatMedicalFees": "Gastos médicos en el extranjero", "expatHospitalFees": "Gastos médicos en el extranjero", "repatriationAssistance": "Repatriación", "rapatriationAssistance": "Repatriación", "expatRepatriation": "Repatriación", "cancelTrip": "Cancelación del viaje", "privateRC": "Responsabilidad civil", "privateLiability": "Responsabilidad civil", "expatCivilLiability": "Responsabilidad civil", "suitcaseInsurance": "Equipaje", "assistance247": "Asistencia 24 h"}}, "fr": {"intents": [["forTourism", "Vacances / voyage simple"], ["annual", "Multivoyage annuel"], ["schengenArea", "Demande de visa Schengen"], ["digitalNomad", "Nomade numérique / télétravail"], ["expat", "Expatriation (1 an)"], ["studyInternship", "Études ou stage"], ["cruise", "Croisière"], ["aupair", "Au pair"], ["whv", "Visa vacances-travail (PVT)"], ["groupTravel", "Voyage de groupe"], ["cancellation", "Annulation seule"]], "f": {"intent": "Type de voyage", "residence": "Pays de résidence", "dest": "Destinations", "destPh": "Tapez un pays puis Entrée", "schengen": "+ Ajouter l'espace Schengen", "start": "Départ", "end": "Retour", "count": "Voyageurs", "ages": "Âge de chaque voyageur", "ageOf": "Âge du voyageur {n}", "agePh": "Âge", "remove": "Retirer", "cancel": "Ajouter la garantie annulation", "tripPrice": "Prix total du voyage (€)", "tripPricePh": "Pour tout le groupe", "sports": "Sports d'hiver ou extrêmes", "submit": "Voir mes tarifs", "loading": "Comparaison des assureurs…", "writeUs": "Laisser les détails du voyage", "sandbox": "Mode test : données d'exemple, pas de vrais tarifs.", "found": "{n} offres pour votre voyage", "sortBy": "Trier", "sortCover": "Meilleure garantie médicale d'abord", "sortPrice": "Prix le plus bas d'abord", "from": "à partir de", "total": "total, tous voyageurs", "underwritten": "Assureur : {insurer}", "choose": "Choisir cette formule", "opening": "Ouverture du formulaire sécurisé…", "ipid": "Document d'information (IPID)", "terms": "Conditions du contrat", "disclosure": "Vous finalisez l'achat et payez sur le formulaire sécurisé de HelloSafe (ORIAS 21008038), qui distribue ces contrats. L'assureur indiqué sur chaque offre porte le contrat. Adler & Rochefort fournit uniquement cette comparaison, n'agit pas comme intermédiaire pour ces contrats et perçoit une rémunération de HelloSafe."}, "err": {"generic": "La tarification n'est pas disponible pour le moment. Réessayez dans un instant.", "NOT_LIVE": "Les prix en ligne seront bientôt disponibles ici. Laissez ci-dessous les détails du voyage et nous vous préviendrons par e-mail.", "NO_OFFERS": "Aucune offre en ligne ne correspond encore à ce voyage. Laissez ci-dessous les détails et nous vous préviendrons par e-mail.", "NO_DESTINATIONS": "Ajoutez au moins une destination.", "NO_TRAVELLERS": "Indiquez l'âge de chaque voyageur.", "BAD_DATES": "Vérifiez les dates : le retour doit être le jour du départ ou après.", "START_IN_PAST": "La date de départ ne peut pas être passée.", "CANCELLATION_NEEDS_TRIP_PRICE": "Indiquez le prix total du voyage pour ajouter l'annulation.", "QUOTA_EXCEEDED": "La tarification en ligne a atteint sa limite du jour. Réessayez demain ou laissez ci-dessous les détails du voyage.", "RATE_LIMITED": "Trop de recherches simultanées. Réessayez dans quelques secondes."}, "st": {"perDay": " / jour", "trip_price": "Jusqu'au prix du voyage", "studies_amount": "Jusqu'aux frais de scolarité", "included": "Inclus", "unlimited": "Illimité", "actual_costs": "Frais réels", "return_ticket": "Billet retour", "many_reasons": "Motifs listés", "any_justified_reason": "Tout motif justifié", "see_conditions": "Voir conditions", "not_available": "Non couvert"}, "g": {"hospitalFeesAbroad": "Frais médicaux à l'étranger", "expatMedicalFees": "Frais médicaux à l'étranger", "expatHospitalFees": "Frais médicaux à l'étranger", "repatriationAssistance": "Rapatriement", "rapatriationAssistance": "Rapatriement", "expatRepatriation": "Rapatriement", "cancelTrip": "Annulation du voyage", "privateRC": "Responsabilité civile", "privateLiability": "Responsabilité civile", "expatCivilLiability": "Responsabilité civile", "suitcaseInsurance": "Bagages", "assistance247": "Assistance 24 h/24"}}, "il": {"intents": [["forTourism", "חופשה / נסיעה בודדת"], ["annual", "שנתי לנסיעות מרובות"], ["schengenArea", "בקשת ויזת שנגן"], ["digitalNomad", "נווד דיגיטלי / עבודה מרחוק"], ["expat", "רילוקיישן (שנה)"], ["studyInternship", "לימודים או התמחות"], ["cruise", "שייט"], ["aupair", "או פר"], ["whv", "ויזת עבודה וחופשה"], ["groupTravel", "נסיעה קבוצתית"], ["cancellation", "ביטול נסיעה בלבד"]], "f": {"intent": "סוג הנסיעה", "residence": "מדינת מגורים", "dest": "יעדים", "destPh": "הקלידו מדינה והקישו Enter", "schengen": "+ הוספת אזור שנגן", "start": "יציאה", "end": "חזרה", "count": "נוסעים", "ages": "גיל כל נוסע", "ageOf": "גיל נוסע {n}", "agePh": "גיל", "remove": "הסרה", "cancel": "הוספת כיסוי ביטול נסיעה", "tripPrice": "מחיר הנסיעה הכולל (€)", "tripPricePh": "לכל הקבוצה", "sports": "ספורט חורף או אתגרי", "submit": "לצפייה במחירים שלי", "loading": "משווים חברות ביטוח…", "writeUs": "השאירו פרטי נסיעה", "sandbox": "מצב בדיקה: נתוני דוגמה, לא מחירים אמיתיים.", "found": "{n} הצעות לנסיעה שלכם", "sortBy": "מיון", "sortCover": "הכיסוי הרפואי הטוב ביותר קודם", "sortPrice": "המחיר הנמוך ביותר קודם", "from": "החל מ־", "total": "סה״כ, כל הנוסעים", "underwritten": "חברת ביטוח: {insurer}", "choose": "בחירת תוכנית זו", "opening": "פותחים את הטופס המאובטח…", "ipid": "מסמך מידע על המוצר (IPID)", "terms": "תנאי הפוליסה", "disclosure": "משלימים את הרכישה ומשלמים בטופס המאובטח של HelloSafe (ORIAS 21008038), שמשווקת פוליסות אלה. חברת הביטוח המצוינת בכל הצעה מנפיקה את הפוליסה. Adler & Rochefort מספקת את ההשוואה בלבד, אינה פועלת כמתווכת בפוליסות אלה ומקבלת תגמול מ־HelloSafe."}, "err": {"generic": "התמחור אינו זמין כרגע. נסו שוב בעוד רגע.", "NOT_LIVE": "מחירים מקוונים יהיו זמינים כאן בקרוב. השאירו למטה את פרטי הנסיעה ונעדכן אתכם בדוא״ל.", "NO_OFFERS": "עדיין אין הצעה מקוונת לנסיעה זו. השאירו למטה את הפרטים ונעדכן אתכם בדוא״ל.", "NO_DESTINATIONS": "הוסיפו לפחות יעד אחד.", "NO_TRAVELLERS": "הזינו את גיל כל נוסע.", "BAD_DATES": "בדקו את התאריכים: החזרה צריכה להיות ביום היציאה או אחריו.", "START_IN_PAST": "תאריך היציאה אינו יכול להיות בעבר.", "CANCELLATION_NEEDS_TRIP_PRICE": "הזינו את מחיר הנסיעה הכולל כדי להוסיף ביטול.", "QUOTA_EXCEEDED": "התמחור המקוון הגיע למגבלה היומית. נסו שוב מחר או השאירו למטה את פרטי הנסיעה.", "RATE_LIMITED": "יותר מדי חיפושים בבת אחת. נסו שוב בעוד כמה שניות."}, "st": {"perDay": " / ליום", "trip_price": "עד מחיר הנסיעה", "studies_amount": "עד שכר הלימוד", "included": "כלול", "unlimited": "ללא הגבלה", "actual_costs": "עלות בפועל", "return_ticket": "כרטיס חזרה", "many_reasons": "סיבות מפורטות", "any_justified_reason": "כל סיבה מוצדקת", "see_conditions": "ראו תנאים", "not_available": "לא מכוסה"}, "g": {"hospitalFeesAbroad": "הוצאות רפואיות בחו״ל", "expatMedicalFees": "הוצאות רפואיות בחו״ל", "expatHospitalFees": "הוצאות רפואיות בחו״ל", "repatriationAssistance": "החזרה לארץ", "rapatriationAssistance": "החזרה לארץ", "expatRepatriation": "החזרה לארץ", "cancelTrip": "ביטול נסיעה", "privateRC": "חבות כלפי צד שלישי", "privateLiability": "חבות כלפי צד שלישי", "expatCivilLiability": "חבות כלפי צד שלישי", "suitcaseInsurance": "כבודה", "assistance247": "סיוע 24/7"}}, "it": {"intents": [["forTourism", "Vacanza / viaggio singolo"], ["annual", "Annuale multiviaggio"], ["schengenArea", "Domanda di visto Schengen"], ["digitalNomad", "Nomade digitale / lavoro da remoto"], ["expat", "Espatrio (1 anno)"], ["studyInternship", "Studio o tirocinio"], ["cruise", "Crociera"], ["aupair", "Au pair"], ["whv", "Visto working holiday"], ["groupTravel", "Viaggio di gruppo"], ["cancellation", "Solo annullamento"]], "f": {"intent": "Tipo di viaggio", "residence": "Paese di residenza", "dest": "Destinazioni", "destPh": "Scrivi un paese e premi Invio", "schengen": "+ Aggiungi l'area Schengen", "start": "Partenza", "end": "Ritorno", "count": "Viaggiatori", "ages": "Età di ogni viaggiatore", "ageOf": "Età del viaggiatore {n}", "agePh": "Età", "remove": "Rimuovi", "cancel": "Aggiungi la copertura annullamento", "tripPrice": "Prezzo totale del viaggio (€)", "tripPricePh": "Per tutto il gruppo", "sports": "Sport invernali o estremi", "submit": "Vedi i miei prezzi", "loading": "Confronto delle compagnie…", "writeUs": "Lascia i dettagli del viaggio", "sandbox": "Modalità test: dati di esempio, non prezzi reali.", "found": "{n} offerte per il tuo viaggio", "sortBy": "Ordina", "sortCover": "Migliore copertura medica prima", "sortPrice": "Prezzo più basso prima", "from": "da", "total": "totale, tutti i viaggiatori", "underwritten": "Compagnia: {insurer}", "choose": "Scegli questo piano", "opening": "Apertura del modulo sicuro…", "ipid": "Documento informativo (IPID)", "terms": "Condizioni di polizza", "disclosure": "Completi l'acquisto e paghi nel modulo sicuro di HelloSafe (ORIAS 21008038), che distribuisce queste polizze. La compagnia indicata in ogni offerta assicura la polizza. Adler & Rochefort fornisce solo questo confronto, non agisce come intermediario per queste polizze e riceve un compenso da HelloSafe."}, "err": {"generic": "Il preventivo non è disponibile in questo momento. Riprova tra poco.", "NOT_LIVE": "I prezzi online saranno disponibili qui a breve. Lascia qui sotto i dettagli del viaggio e ti avviseremo via email.", "NO_OFFERS": "Non c'è ancora un'offerta online per questo viaggio. Lascia qui sotto i dettagli e ti avviseremo via email.", "NO_DESTINATIONS": "Aggiungi almeno una destinazione.", "NO_TRAVELLERS": "Indica l'età di ogni viaggiatore.", "BAD_DATES": "Controlla le date: il ritorno deve essere uguale o successivo alla partenza.", "START_IN_PAST": "La data di partenza non può essere nel passato.", "CANCELLATION_NEEDS_TRIP_PRICE": "Indica il prezzo totale del viaggio per aggiungere l'annullamento.", "QUOTA_EXCEEDED": "Il preventivo online ha raggiunto il limite giornaliero. Riprova domani o lascia qui sotto i dettagli del viaggio.", "RATE_LIMITED": "Troppe ricerche contemporanee. Riprova tra qualche secondo."}, "st": {"perDay": " / giorno", "trip_price": "Fino al prezzo del viaggio", "studies_amount": "Fino alle tasse universitarie", "included": "Incluso", "unlimited": "Illimitato", "actual_costs": "Costi effettivi", "return_ticket": "Biglietto di ritorno", "many_reasons": "Motivi elencati", "any_justified_reason": "Qualsiasi motivo giustificato", "see_conditions": "Vedi condizioni", "not_available": "Non coperto"}, "g": {"hospitalFeesAbroad": "Spese mediche all'estero", "expatMedicalFees": "Spese mediche all'estero", "expatHospitalFees": "Spese mediche all'estero", "repatriationAssistance": "Rimpatrio", "rapatriationAssistance": "Rimpatrio", "expatRepatriation": "Rimpatrio", "cancelTrip": "Annullamento viaggio", "privateRC": "Responsabilità civile", "privateLiability": "Responsabilità civile", "expatCivilLiability": "Responsabilità civile", "suitcaseInsurance": "Bagaglio", "assistance247": "Assistenza 24 h"}}, "nl": {"intents": [["forTourism", "Vakantie / enkele reis"], ["annual", "Doorlopende jaarreis"], ["schengenArea", "Schengenvisumaanvraag"], ["digitalNomad", "Digitale nomade / werken op afstand"], ["expat", "Emigratie (1 jaar)"], ["studyInternship", "Studie of stage"], ["cruise", "Cruise"], ["aupair", "Au pair"], ["whv", "Working holiday-visum"], ["groupTravel", "Groepsreis"], ["cancellation", "Alleen annulering"]], "f": {"intent": "Soort reis", "residence": "Woonland", "dest": "Bestemmingen", "destPh": "Typ een land en druk op Enter", "schengen": "+ Schengengebied toevoegen", "start": "Vertrek", "end": "Terugkeer", "count": "Reizigers", "ages": "Leeftijd van elke reiziger", "ageOf": "Leeftijd van reiziger {n}", "agePh": "Leeftijd", "remove": "Verwijderen", "cancel": "Annuleringsdekking toevoegen", "tripPrice": "Totale reissom (€)", "tripPricePh": "Voor het hele gezelschap", "sports": "Winter- of extreme sporten", "submit": "Mijn premies bekijken", "loading": "Verzekeraars vergelijken…", "writeUs": "Reisgegevens achterlaten", "sandbox": "Testmodus: voorbeeldgegevens, geen echte premies.", "found": "{n} aanbiedingen voor uw reis", "sortBy": "Sorteren", "sortCover": "Beste medische dekking eerst", "sortPrice": "Laagste prijs eerst", "from": "vanaf", "total": "totaal, alle reizigers", "underwritten": "Verzekeraar: {insurer}", "choose": "Deze polis kiezen", "opening": "Beveiligd formulier wordt geopend…", "ipid": "Productinformatie (IPID)", "terms": "Polisvoorwaarden", "disclosure": "U rondt de aankoop af en betaalt in het beveiligde formulier van HelloSafe (ORIAS 21008038), dat deze polissen verkoopt. De verzekeraar in elke aanbieding draagt de polis. Adler & Rochefort biedt alleen deze vergelijking, treedt voor deze polissen niet op als bemiddelaar en ontvangt een vergoeding van HelloSafe."}, "err": {"generic": "De premieberekening is nu niet beschikbaar. Probeer het zo meteen opnieuw.", "NOT_LIVE": "Online prijzen zijn hier binnenkort beschikbaar. Laat hieronder uw reisgegevens achter, dan laten wij het u per e-mail weten.", "NO_OFFERS": "Er is nog geen online aanbieding voor deze reis. Laat hieronder uw reisgegevens achter, dan laten wij het u per e-mail weten.", "NO_DESTINATIONS": "Voeg minstens één bestemming toe.", "NO_TRAVELLERS": "Vul de leeftijd van elke reiziger in.", "BAD_DATES": "Controleer de data: de terugkeer moet op of na het vertrek liggen.", "START_IN_PAST": "De vertrekdatum kan niet in het verleden liggen.", "CANCELLATION_NEEDS_TRIP_PRICE": "Vul de totale reissom in om annulering toe te voegen.", "QUOTA_EXCEEDED": "De online premieberekening heeft haar daglimiet bereikt. Probeer het morgen opnieuw of laat hieronder uw reisgegevens achter.", "RATE_LIMITED": "Te veel zoekopdrachten tegelijk. Probeer het over enkele seconden opnieuw."}, "st": {"perDay": " / dag", "trip_price": "Tot de reissom", "studies_amount": "Tot het collegegeld", "included": "Inbegrepen", "unlimited": "Onbeperkt", "actual_costs": "Werkelijke kosten", "return_ticket": "Retourticket", "many_reasons": "Vermelde redenen", "any_justified_reason": "Elke gegronde reden", "see_conditions": "Zie voorwaarden", "not_available": "Niet gedekt"}, "g": {"hospitalFeesAbroad": "Medische kosten buitenland", "expatMedicalFees": "Medische kosten buitenland", "expatHospitalFees": "Medische kosten buitenland", "repatriationAssistance": "Repatriëring", "rapatriationAssistance": "Repatriëring", "expatRepatriation": "Repatriëring", "cancelTrip": "Annulering", "privateRC": "Aansprakelijkheid", "privateLiability": "Aansprakelijkheid", "expatCivilLiability": "Aansprakelijkheid", "suitcaseInsurance": "Bagage", "assistance247": "24/7 hulpverlening"}}, "pl": {"intents": [["forTourism", "Wakacje / pojedyncza podróż"], ["annual", "Roczne, wiele wyjazdów"], ["schengenArea", "Wniosek o wizę Schengen"], ["digitalNomad", "Cyfrowy nomada / praca zdalna"], ["expat", "Emigracja (1 rok)"], ["studyInternship", "Studia lub staż"], ["cruise", "Rejs"], ["aupair", "Au pair"], ["whv", "Wiza working holiday"], ["groupTravel", "Podróż grupowa"], ["cancellation", "Tylko rezygnacja"]], "f": {"intent": "Rodzaj podróży", "residence": "Kraj zamieszkania", "dest": "Cele podróży", "destPh": "Wpisz kraj i naciśnij Enter", "schengen": "+ Dodaj strefę Schengen", "start": "Wyjazd", "end": "Powrót", "count": "Podróżni", "ages": "Wiek każdego podróżnego", "ageOf": "Wiek podróżnego {n}", "agePh": "Wiek", "remove": "Usuń", "cancel": "Dodaj rezygnację z podróży", "tripPrice": "Łączna cena wyjazdu (€)", "tripPricePh": "Za całą grupę", "sports": "Sporty zimowe lub ekstremalne", "submit": "Zobacz moje ceny", "loading": "Porównujemy ubezpieczycieli…", "writeUs": "Zostaw szczegóły podróży", "sandbox": "Tryb testowy: przykładowe dane, nie prawdziwe ceny.", "found": "{n} ofert dla Twojej podróży", "sortBy": "Sortuj", "sortCover": "Najlepsza ochrona medyczna najpierw", "sortPrice": "Najniższa cena najpierw", "from": "od", "total": "łącznie, wszyscy podróżni", "underwritten": "Ubezpieczyciel: {insurer}", "choose": "Wybieram ten plan", "opening": "Otwieramy bezpieczny formularz…", "ipid": "Karta produktu (IPID)", "terms": "Warunki ubezpieczenia", "disclosure": "Zakup kończysz i płacisz w bezpiecznym formularzu HelloSafe (ORIAS 21008038), który dystrybuuje te polisy. Polisy udziela ubezpieczyciel wskazany w ofercie. Adler & Rochefort udostępnia jedynie to porównanie, nie działa jako pośrednik dla tych polis i otrzymuje wynagrodzenie od HelloSafe."}, "err": {"generic": "Wycena jest teraz niedostępna. Spróbuj ponownie za chwilę.", "NOT_LIVE": "Ceny online będą tu wkrótce dostępne. Zostaw poniżej szczegóły podróży, a powiadomimy Cię e-mailem.", "NO_OFFERS": "Dla tej podróży nie ma jeszcze oferty online. Zostaw poniżej szczegóły, a powiadomimy Cię e-mailem.", "NO_DESTINATIONS": "Dodaj co najmniej jeden cel podróży.", "NO_TRAVELLERS": "Podaj wiek każdego podróżnego.", "BAD_DATES": "Sprawdź daty: powrót musi być w dniu wyjazdu lub później.", "START_IN_PAST": "Data wyjazdu nie może być w przeszłości.", "CANCELLATION_NEEDS_TRIP_PRICE": "Podaj łączną cenę wyjazdu, aby dodać rezygnację.", "QUOTA_EXCEEDED": "Wycena online osiągnęła dzienny limit. Spróbuj jutro lub zostaw poniżej szczegóły podróży.", "RATE_LIMITED": "Zbyt wiele wyszukiwań naraz. Spróbuj ponownie za kilka sekund."}, "st": {"perDay": " / dzień", "trip_price": "Do ceny wyjazdu", "studies_amount": "Do kwoty czesnego", "included": "W cenie", "unlimited": "Bez limitu", "actual_costs": "Rzeczywiste koszty", "return_ticket": "Bilet powrotny", "many_reasons": "Wymienione powody", "any_justified_reason": "Każdy uzasadniony powód", "see_conditions": "Zob. warunki", "not_available": "Brak ochrony"}, "g": {"hospitalFeesAbroad": "Koszty leczenia za granicą", "expatMedicalFees": "Koszty leczenia za granicą", "expatHospitalFees": "Koszty leczenia za granicą", "repatriationAssistance": "Transport do kraju", "rapatriationAssistance": "Transport do kraju", "expatRepatriation": "Transport do kraju", "cancelTrip": "Rezygnacja z podróży", "privateRC": "OC w życiu prywatnym", "privateLiability": "OC w życiu prywatnym", "expatCivilLiability": "OC w życiu prywatnym", "suitcaseInsurance": "Bagaż", "assistance247": "Assistance 24/7"}}, "pt": {"intents": [["forTourism", "Férias / viagem única"], ["annual", "Anual multiviagem"], ["schengenArea", "Pedido de visto Schengen"], ["digitalNomad", "Nómada digital / trabalho remoto"], ["expat", "Expatriação (1 ano)"], ["studyInternship", "Estudos ou estágio"], ["cruise", "Cruzeiro"], ["aupair", "Au pair"], ["whv", "Visto working holiday"], ["groupTravel", "Viagem de grupo"], ["cancellation", "Só anulação"]], "f": {"intent": "Tipo de viagem", "residence": "País de residência", "dest": "Destinos", "destPh": "Escreva um país e prima Enter", "schengen": "+ Adicionar o espaço Schengen", "start": "Partida", "end": "Regresso", "count": "Viajantes", "ages": "Idade de cada viajante", "ageOf": "Idade do viajante {n}", "agePh": "Idade", "remove": "Remover", "cancel": "Acrescentar cobertura de anulação", "tripPrice": "Preço total da viagem (€)", "tripPricePh": "Para todo o grupo", "sports": "Desportos de inverno ou radicais", "submit": "Ver os meus preços", "loading": "A comparar seguradoras…", "writeUs": "Deixar os dados da viagem", "sandbox": "Modo de teste: dados de exemplo, não são preços reais.", "found": "{n} propostas para a sua viagem", "sortBy": "Ordenar", "sortCover": "Melhor cobertura médica primeiro", "sortPrice": "Preço mais baixo primeiro", "from": "desde", "total": "total, todos os viajantes", "underwritten": "Seguradora: {insurer}", "choose": "Escolher este plano", "opening": "A abrir o formulário seguro…", "ipid": "Informação do produto (IPID)", "terms": "Condições da apólice", "disclosure": "Conclui a compra e paga no formulário seguro da HelloSafe (ORIAS 21008038), que comercializa estes seguros. A seguradora indicada em cada proposta subscreve a apólice. A Adler & Rochefort apenas disponibiliza esta comparação, não atua como mediador nestes seguros e recebe uma remuneração da HelloSafe."}, "err": {"generic": "A cotação não está disponível neste momento. Tente novamente dentro de instantes.", "NOT_LIVE": "Os preços online estarão disponíveis aqui em breve. Deixe abaixo os dados da viagem e avisamos por email.", "NO_OFFERS": "Ainda não há proposta online para esta viagem. Deixe abaixo os dados da viagem e avisamos por email se houver.", "NO_DESTINATIONS": "Acrescente pelo menos um destino.", "NO_TRAVELLERS": "Indique a idade de cada viajante.", "BAD_DATES": "Verifique as datas: o regresso tem de ser igual ou posterior à partida.", "START_IN_PAST": "A data de partida não pode estar no passado.", "CANCELLATION_NEEDS_TRIP_PRICE": "Indique o preço total da viagem para acrescentar a anulação.", "QUOTA_EXCEEDED": "A cotação online atingiu o limite diário. Tente novamente amanhã ou deixe abaixo os dados da viagem.", "RATE_LIMITED": "Demasiadas pesquisas em simultâneo. Tente novamente dentro de alguns segundos."}, "st": {"perDay": " / dia", "trip_price": "Até ao preço da viagem", "studies_amount": "Até às propinas", "included": "Incluído", "unlimited": "Ilimitado", "actual_costs": "Custos reais", "return_ticket": "Bilhete de regresso", "many_reasons": "Motivos listados", "any_justified_reason": "Qualquer motivo justificado", "see_conditions": "Ver condições", "not_available": "Não coberto"}, "g": {"hospitalFeesAbroad": "Despesas médicas no estrangeiro", "expatMedicalFees": "Despesas médicas no estrangeiro", "expatHospitalFees": "Despesas médicas no estrangeiro", "repatriationAssistance": "Repatriamento", "rapatriationAssistance": "Repatriamento", "expatRepatriation": "Repatriamento", "cancelTrip": "Anulação da viagem", "privateRC": "Responsabilidade civil", "privateLiability": "Responsabilidade civil", "expatCivilLiability": "Responsabilidade civil", "suitcaseInsurance": "Bagagem", "assistance247": "Assistência 24h"}}, "se": {"intents": [["forTourism", "Semester / enskild resa"], ["annual", "Årsreseförsäkring"], ["schengenArea", "Ansökan om Schengenvisum"], ["digitalNomad", "Digital nomad / distansarbete"], ["expat", "Utlandsflytt (1 år)"], ["studyInternship", "Studier eller praktik"], ["cruise", "Kryssning"], ["aupair", "Au pair"], ["whv", "Working holiday-visum"], ["groupTravel", "Gruppresa"], ["cancellation", "Endast avbeställning"]], "f": {"intent": "Typ av resa", "residence": "Bosättningsland", "dest": "Resmål", "destPh": "Skriv ett land och tryck Enter", "schengen": "+ Lägg till Schengenområdet", "start": "Avresa", "end": "Hemresa", "count": "Resenärer", "ages": "Ålder för varje resenär", "ageOf": "Ålder för resenär {n}", "agePh": "Ålder", "remove": "Ta bort", "cancel": "Lägg till avbeställningsskydd", "tripPrice": "Resans totalpris (€)", "tripPricePh": "För hela sällskapet", "sports": "Vinter- eller extremsport", "submit": "Se mina priser", "loading": "Jämför försäkringsbolag…", "writeUs": "Lämna reseuppgifter", "sandbox": "Testläge: exempeldata, inte riktiga priser.", "found": "{n} erbjudanden för din resa", "sortBy": "Sortera", "sortCover": "Bäst vårdskydd först", "sortPrice": "Lägsta pris först", "from": "från", "total": "totalt, alla resenärer", "underwritten": "Försäkringsbolag: {insurer}", "choose": "Välj detta alternativ", "opening": "Öppnar det säkra formuläret…", "ipid": "Produktfaktablad (IPID)", "terms": "Försäkringsvillkor", "disclosure": "Du slutför köpet och betalar i det säkra formuläret hos HelloSafe (ORIAS 21008038), som säljer dessa försäkringar. Bolaget i varje erbjudande meddelar försäkringen. Adler & Rochefort tillhandahåller endast jämförelsen, förmedlar inte dessa försäkringar och får ersättning från HelloSafe."}, "err": {"generic": "Prissättningen är inte tillgänglig just nu. Försök igen om en stund.", "NOT_LIVE": "Onlinepriser blir snart tillgängliga här. Lämna dina reseuppgifter nedan så meddelar vi dig via e-post.", "NO_OFFERS": "Det finns ännu inget onlineerbjudande för resan. Lämna uppgifterna nedan så meddelar vi dig via e-post.", "NO_DESTINATIONS": "Lägg till minst ett resmål.", "NO_TRAVELLERS": "Ange ålder för varje resenär.", "BAD_DATES": "Kontrollera datumen: hemresan måste vara samma dag som avresan eller senare.", "START_IN_PAST": "Avresedatumet kan inte ligga bakåt i tiden.", "CANCELLATION_NEEDS_TRIP_PRICE": "Ange resans totalpris för att lägga till avbeställning.", "QUOTA_EXCEEDED": "Onlineprissättningen har nått dagens gräns. Försök igen i morgon eller lämna reseuppgifterna nedan.", "RATE_LIMITED": "För många sökningar samtidigt. Försök igen om några sekunder."}, "st": {"perDay": " / dag", "trip_price": "Upp till resans pris", "studies_amount": "Upp till studieavgiften", "included": "Ingår", "unlimited": "Obegränsat", "actual_costs": "Faktiska kostnader", "return_ticket": "Returbiljett", "many_reasons": "Angivna skäl", "any_justified_reason": "Varje giltigt skäl", "see_conditions": "Se villkor", "not_available": "Ingår inte"}, "g": {"hospitalFeesAbroad": "Vårdkostnader utomlands", "expatMedicalFees": "Vårdkostnader utomlands", "expatHospitalFees": "Vårdkostnader utomlands", "repatriationAssistance": "Hemtransport", "rapatriationAssistance": "Hemtransport", "expatRepatriation": "Hemtransport", "cancelTrip": "Avbeställning", "privateRC": "Ansvar", "privateLiability": "Ansvar", "expatCivilLiability": "Ansvar", "suitcaseInsurance": "Bagage", "assistance247": "Assistans dygnet runt"}}, "zh": {"intents": [["forTourism", "度假 / 单次旅行"], ["annual", "全年多次旅行"], ["schengenArea", "申根签证申请"], ["digitalNomad", "数字游民 / 远程工作"], ["expat", "外派（1 年）"], ["studyInternship", "留学或实习"], ["cruise", "邮轮"], ["aupair", "互惠生"], ["whv", "打工度假签证"], ["groupTravel", "团体旅行"], ["cancellation", "仅取消保障"]], "f": {"intent": "行程类型", "residence": "居住国", "dest": "目的地", "destPh": "输入国家并按 Enter", "schengen": "+ 添加申根区", "start": "出发", "end": "返回", "count": "旅客人数", "ages": "每位旅客的年龄", "ageOf": "第 {n} 位旅客年龄", "agePh": "年龄", "remove": "移除", "cancel": "添加行程取消保障", "tripPrice": "行程总价（欧元）", "tripPricePh": "全体旅客", "sports": "冬季或极限运动", "submit": "查看我的价格", "loading": "正在比较保险公司…", "writeUs": "留下行程信息", "sandbox": "测试模式：示例数据，并非真实价格。", "found": "为您的行程找到 {n} 个报价", "sortBy": "排序", "sortCover": "医疗保障最佳优先", "sortPrice": "价格最低优先", "from": "起", "total": "合计，全体旅客", "underwritten": "承保公司：{insurer}", "choose": "选择此方案", "opening": "正在打开安全表单…", "ipid": "产品信息文件（IPID）", "terms": "保单条款", "disclosure": "您将在 HelloSafe（ORIAS 21008038）的安全表单上完成购买并付款，HelloSafe 负责销售这些保单。每个报价中注明的保险公司承保该保单。Adler & Rochefort 仅提供本比价服务，不担任这些保单的中介，并从 HelloSafe 获得报酬。"}, "err": {"generic": "报价暂时不可用，请稍后再试。", "NOT_LIVE": "在线价格即将在此提供。请在下方留下行程信息，我们会通过电子邮件通知您。", "NO_OFFERS": "此行程暂无在线报价。请在下方留下行程信息，有报价时我们会通过电子邮件通知您。", "NO_DESTINATIONS": "请至少添加一个目的地。", "NO_TRAVELLERS": "请填写每位旅客的年龄。", "BAD_DATES": "请检查日期：返回日期必须等于或晚于出发日期。", "START_IN_PAST": "出发日期不能早于今天。", "CANCELLATION_NEEDS_TRIP_PRICE": "添加取消保障需填写行程总价。", "QUOTA_EXCEEDED": "今日在线报价次数已达上限。请明天再试，或在下方留下行程信息。", "RATE_LIMITED": "同时搜索过多。请几秒后再试。"}, "st": {"perDay": " / 天", "trip_price": "不超过行程价格", "studies_amount": "不超过学费", "included": "包含", "unlimited": "无上限", "actual_costs": "实际费用", "return_ticket": "返程机票", "many_reasons": "列明原因", "any_justified_reason": "任何正当理由", "see_conditions": "见条款", "not_available": "不保"}, "g": {"hospitalFeesAbroad": "海外医疗费用", "expatMedicalFees": "海外医疗费用", "expatHospitalFees": "海外医疗费用", "repatriationAssistance": "医疗送返", "rapatriationAssistance": "医疗送返", "expatRepatriation": "医疗送返", "cancelTrip": "行程取消", "privateRC": "个人责任", "privateLiability": "个人责任", "expatCivilLiability": "个人责任", "suitcaseInsurance": "行李", "assistance247": "24 小时救援"}}};
  var MODAL = {"en": ["Secure checkout with HelloSafe", "Payment and your policy are handled by HelloSafe, the regulated broker.", "Close", "Open in a new tab"], "pt": ["Contratação segura com a HelloSafe", "O pagamento e a apólice ficam com a HelloSafe, corretora de seguros regulada.", "Fechar", "Abrir num novo separador"], "de": ["Sicherer Abschluss bei HelloSafe", "Zahlung und Vertrag laufen über HelloSafe, den zugelassenen Versicherungsmakler.", "Schließen", "In neuem Tab öffnen"], "es": ["Contratación segura con HelloSafe", "El pago y tu póliza los gestiona HelloSafe, corredor de seguros regulado.", "Cerrar", "Abrir en una pestaña nueva"], "fr": ["Souscription sécurisée avec HelloSafe", "Le paiement et votre contrat sont gérés par HelloSafe, courtier en assurance réglementé.", "Fermer", "Ouvrir dans un nouvel onglet"], "it": ["Acquisto sicuro con HelloSafe", "Il pagamento e la polizza sono gestiti da HelloSafe, broker assicurativo regolamentato.", "Chiudi", "Apri in una nuova scheda"], "nl": ["Veilig afsluiten bij HelloSafe", "Betaling en uw polis worden verzorgd door HelloSafe, de gereguleerde verzekeringsmakelaar.", "Sluiten", "Openen in nieuw tabblad"], "pl": ["Bezpieczny zakup w HelloSafe", "Płatność i polisę obsługuje HelloSafe, regulowany broker ubezpieczeniowy.", "Zamknij", "Otwórz w nowej karcie"], "se": ["Säkert köp hos HelloSafe", "Betalning och försäkring hanteras av HelloSafe, den reglerade försäkringsförmedlaren.", "Stäng", "Öppna i ny flik"], "dk": ["Sikkert køb hos HelloSafe", "Betaling og forsikring håndteres af HelloSafe, den regulerede forsikringsmægler.", "Luk", "Åbn i ny fane"], "il": ["רכישה מאובטחת עם HelloSafe", "התשלום והפוליסה מטופלים על ידי HelloSafe, ברוקר ביטוח מפוקח.", "סגירה", "פתיחה בכרטיסייה חדשה"], "zh": ["通过 HelloSafe 安全投保", "付款和保单由受监管的保险经纪公司 HelloSafe 处理。", "关闭", "在新标签页中打开"]};
  var root = document.getElementById('ar-tq');
  if (!root || root.getAttribute('data-tq-mounted')) return;
  root.setAttribute('data-tq-mounted', '1');
  var lang = root.getAttribute('data-lang') || 'en';
  var T = I18N[lang] || I18N.en;
  var dataEl = document.getElementById('ar-tq-i18n');
  if (dataEl) { try { T = JSON.parse(dataEl.textContent); } catch (e) {} }
  var M = MODAL[lang] || MODAL.en;
  var locale = root.getAttribute('data-locale') || 'en-GB';
  var CODES = 'AF AX AL DZ AS AD AO AI AQ AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BQ BA BW BV BR IO BN BG BF BI CV KH CM CA KY CF TD CL CN CX CC CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF TF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HM VA HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU NF MK MP NO OM PK PW PS PA PG PY PE PH PN PL PT PR QA RE RO RU RW BL SH KN LC MF PM VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA GS SS ES LK SD SR SJ SE CH SY TW TJ TZ TH TL TG TK TO TT TN TR TM TC TV UG UA AE GB US UM UY UZ VU VE VN VG VI WF EH YE ZM ZW'.split(' ');
  var SCHENGEN = 'AT BE BG HR CZ DK EE FI FR DE GR HU IS IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH'.split(' ');
  var dn = null;
  try { dn = new Intl.DisplayNames([locale, 'en'], { type: 'region' }); } catch (e) {}
  function cname(c) { try { return (dn && dn.of(c)) || c; } catch (e) { return c; } }
  var countries = CODES.map(function (c) { return { c: c, n: cname(c) }; })
    .sort(function (a, b) { return a.n.localeCompare(b.n, locale); });
  var preview = '';
  try { preview = new URLSearchParams(location.search).get('preview') || ''; } catch (e) {}

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (x) { if (x) n.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
    return n;
  }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function addDays(s, n) { var d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
  function track(name, params) { try { if (window.gtag) window.gtag('event', name, params || {}); } catch (e) {} }

  // ---------- form ----------
  var today = iso(new Date());
  var state = { dest: [], sessionId: null, trip: null, offers: [], sort: 'cover' };

  var intentSel = el('select', { id: 'tq-intent', name: 'intent', required: 'required' });
  T.intents.forEach(function (x) { intentSel.appendChild(el('option', { value: x[0], text: x[1] })); });

  var resSel = el('select', { id: 'tq-res', name: 'residence', required: 'required' });
  countries.forEach(function (x) { resSel.appendChild(el('option', { value: x.c, text: x.n })); });
  resSel.value = root.getAttribute('data-residence') || 'PT';

  var dl = el('datalist', { id: 'tq-countries' });
  countries.forEach(function (x) { dl.appendChild(el('option', { value: x.n })); });
  var destIn = el('input', { id: 'tq-dest', type: 'text', list: 'tq-countries', autocomplete: 'off', placeholder: T.f.destPh });
  var chips = el('div', { class: 'tq-chips', 'aria-live': 'polite' });
  var schBtn = el('button', { type: 'button', class: 'tq-link', text: T.f.schengen });

  var start = el('input', { id: 'tq-start', type: 'date', min: today, required: 'required', value: addDays(today, 14) });
  var end = el('input', { id: 'tq-end', type: 'date', min: today, required: 'required', value: addDays(today, 24) });
  var endWrap;

  var count = el('select', { id: 'tq-count' });
  for (var i = 1; i <= 8; i++) count.appendChild(el('option', { value: String(i), text: String(i) }));
  var ages = el('div', { class: 'tq-ages' });

  var cancel = el('input', { id: 'tq-cancel', type: 'checkbox' });
  var tripPrice = el('input', { id: 'tq-price', type: 'number', min: '1', step: '1', inputmode: 'numeric', placeholder: T.f.tripPricePh });
  var priceWrap = el('div', { class: 'tq-field tq-hide' }, [el('label', { for: 'tq-price', text: T.f.tripPrice }), tripPrice]);
  var sports = el('input', { id: 'tq-sports', type: 'checkbox' });

  var submit = el('button', { type: 'submit', class: 'tq-submit', text: T.f.submit });
  var msg = el('p', { class: 'tq-msg', role: 'status' });
  var results = el('div', { class: 'tq-results', id: 'tq-results', tabindex: '-1' });

  function field(label, input, id, extra) {
    return el('div', { class: 'tq-field' + (extra ? ' ' + extra : '') }, [el('label', { for: id, text: label }), input]);
  }
  function renderAges() {
    var n = Number(count.value), old = [].slice.call(ages.querySelectorAll('input')).map(function (x) { return x.value; });
    ages.innerHTML = '';
    for (var k = 0; k < n; k++) {
      var a = el('input', { type: 'number', min: '0', max: '110', step: '1', inputmode: 'numeric', required: 'required',
        'aria-label': T.f.ageOf.replace('{n}', k + 1), placeholder: T.f.agePh, value: old[k] || (k === 0 ? '' : '') });
      ages.appendChild(a);
    }
  }
  function renderChips() {
    chips.innerHTML = '';
    state.dest.forEach(function (c) {
      var b = el('button', { type: 'button', class: 'tq-chip', 'aria-label': T.f.remove + ' ' + cname(c) }, [cname(c) + ' ×']);
      b.addEventListener('click', function () { state.dest = state.dest.filter(function (x) { return x !== c; }); renderChips(); });
      chips.appendChild(b);
    });
  }
  function addDest(code) {
    if (code && state.dest.indexOf(code) < 0 && state.dest.length < 20) state.dest.push(code);
    renderChips();
  }
  function resolve(loose) {
    var v = destIn.value.trim().toLowerCase();
    if (!v) return false;
    var hit = countries.filter(function (x) { return x.n.toLowerCase() === v || x.c.toLowerCase() === v; })[0];
    if (!hit && loose) hit = countries.filter(function (x) { return x.n.toLowerCase().indexOf(v) === 0; })[0];
    if (hit) { addDest(hit.c); destIn.value = ''; return true; }
    return false;
  }
  destIn.addEventListener('change', function () { resolve(false); });
  destIn.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    resolve(true);
  });
  schBtn.addEventListener('click', function () { SCHENGEN.forEach(function (c) { if (state.dest.length < 20) addDest(c); }); });
  count.addEventListener('change', renderAges);
  cancel.addEventListener('change', function () { priceWrap.classList.toggle('tq-hide', !cancel.checked); });
  function syncIntent() {
    var annual = intentSel.value === 'annual' || intentSel.value === 'expat';
    if (annual) end.value = addDays(start.value, 364);
    endWrap.classList.toggle('tq-dim', annual);
    end.readOnly = annual;
    if (intentSel.value === 'cancellation') { cancel.checked = true; priceWrap.classList.remove('tq-hide'); }
  }
  intentSel.addEventListener('change', syncIntent);
  start.addEventListener('change', function () {
    end.min = start.value;
    if (end.value < start.value) end.value = addDays(start.value, 7);
    syncIntent();
  });

  endWrap = field(T.f.end, end, 'tq-end');
  var form = el('form', { class: 'tq-form', novalidate: 'novalidate' }, [
    el('div', { class: 'tq-grid' }, [
      field(T.f.intent, intentSel, 'tq-intent', 'tq-wide'),
      field(T.f.residence, resSel, 'tq-res'),
      el('div', { class: 'tq-field' }, [el('label', { for: 'tq-dest', text: T.f.dest }), destIn, dl, schBtn]),
      el('div', { class: 'tq-wide' }, [chips]),
      field(T.f.start, start, 'tq-start'),
      endWrap,
      field(T.f.count, count, 'tq-count'),
      el('div', { class: 'tq-field' }, [el('span', { class: 'tq-lab', text: T.f.ages }), ages]),
      el('div', { class: 'tq-field tq-wide tq-checks' }, [
        el('label', { class: 'tq-check' }, [cancel, ' ' + T.f.cancel]),
        el('label', { class: 'tq-check' }, [sports, ' ' + T.f.sports]),
      ]),
      priceWrap,
    ]),
    submit, msg,
  ]);
  root.appendChild(form);
  root.appendChild(results);
  renderAges();
  // sensible default destination per page
  (root.getAttribute('data-dest') || '').split(',').filter(Boolean).forEach(addDest);
  // landing-page presets: trip type and sports option
  var presetIntent = root.getAttribute('data-intent');
  if (presetIntent && T.intents.some(function (x) { return x[0] === presetIntent; })) { intentSel.value = presetIntent; syncIntent(); }
  if (root.getAttribute('data-sports') === '1') sports.checked = true;

  function api(path, body) {
    var h = { 'content-type': 'application/json' };
    if (preview) h['x-ar-preview'] = preview;
    return fetch(path, { method: 'POST', headers: h, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._status = r.status; return j; }); });
  }
  function err(code) {
    var e = T.err[code] || T.err.generic;
    msg.textContent = e;
    msg.className = 'tq-msg tq-err';
  }
  function notLive() {
    results.innerHTML = '';
    results.appendChild(el('div', { class: 'tq-notlive' }, [
      el('p', { text: T.err.NOT_LIVE }),
      el('a', { class: 'tq-btn', href: '#ipmi-pedido', text: T.f.writeUs }),
    ]));
    msg.textContent = '';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    msg.className = 'tq-msg';
    var trav = [].slice.call(ages.querySelectorAll('input')).map(function (x) { return { age: parseInt(x.value, 10) }; });
    if (destIn.value) resolve(true);
    if (!state.dest.length) return err('NO_DESTINATIONS');
    if (trav.some(function (t) { return !(t.age >= 0 && t.age <= 110); })) return err('NO_TRAVELLERS');
    if (!start.value || !end.value || end.value < start.value) return err('BAD_DATES');
    var trip = {
      intent: intentSel.value, startDate: start.value, endDate: end.value,
      countryResidence: resSel.value, arrivalCountries: state.dest.slice(), travellers: trav,
      currency: 'EUR',
    };
    if (cancel.checked) { trip.shouldCoverCancellation = true; trip.tripPrice = Number(tripPrice.value); }
    if (sports.checked) trip.shouldCoverExtremeSports = true;
    var sameTraveller = state.sessionId ? { sessionId: state.sessionId } : {};
    submit.disabled = true;
    msg.textContent = T.f.loading;
    results.innerHTML = '';
    track('travel_quote_request', { intent: trip.intent, residence: trip.countryResidence, travellers: trav.length });
    api('/api/travel/quote', Object.assign({ trip: trip, language: lang }, sameTraveller)).then(function (j) {
      submit.disabled = false;
      if (j._status === 503) return notLive();
      if (j._status !== 200) return err(j.error);
      state.sessionId = j.sessionId; state.trip = trip; state.offers = j.offers || []; state.labels = j.labels || {}; state.mode = j.mode;
      msg.textContent = '';
      renderResults();
      track('travel_quote_shown', { offers: state.offers.length, mode: j.mode });
      if (state.offers.length) sendToCrm('quote_viewed', { offers: state.offers.length, residence: trip.countryResidence, destinations: trip.arrivalCountries.join(',') });
    }).catch(function () { submit.disabled = false; err('generic'); });
  });

  // ---------- results ----------
  var KEY = [
    ['hospitalFeesAbroad', 'expatMedicalFees', 'expatHospitalFees'],
    ['repatriationAssistance', 'rapatriationAssistance', 'expatRepatriation'],
    ['cancelTrip'],
    ['privateRC', 'privateLiability', 'expatCivilLiability'],
    ['suitcaseInsurance'],
    ['assistance247'],
  ];
  function g(offer, slugs) {
    for (var k = 0; k < slugs.length; k++) if (offer.guarantees && offer.guarantees[slugs[k]]) return [slugs[k], offer.guarantees[slugs[k]]];
    return null;
  }
  function fmtMoney(v, cur) {
    try { return new Intl.NumberFormat(locale, { style: 'currency', currency: cur || 'EUR', maximumFractionDigits: v % 1 ? 2 : 0 }).format(v); }
    catch (e) { return v + ' ' + (cur || ''); }
  }
  function fmtG(x, cur) {
    var s = x.state, v = x.value;
    switch (s) {
      case 'value': return fmtMoney(v, cur);
      case 'per_day': return fmtMoney(v, cur) + T.st.perDay;
      case 'number': return String(v);
      case 'percentage': return v + '%';
      case 'trip_price': return T.st.trip_price;
      case 'studies_amount': return T.st.studies_amount;
      case 'included': case 'unlimited': case 'actual_costs': case 'return_ticket':
      case 'many_reasons': case 'any_justified_reason': case 'see_conditions': case 'not_available':
        return T.st[s];
      default: return null; // unknown state: never shown as covered
    }
  }
  function medical(o) {
    var x = g(o, KEY[0]); if (!x) return 0;
    var s = x[1].state; if (s === 'unlimited' || s === 'actual_costs') return 1e12;
    return s === 'value' ? Number(x[1].value) || 0 : 0;
  }
  function label(slug) { return T.g[slug] || (state.labels && state.labels[slug]) || slug; }

  function renderResults() {
    results.innerHTML = '';
    if (state.mode === 'sandbox') results.appendChild(el('p', { class: 'tq-sandbox', text: T.f.sandbox }));
    if (!state.offers.length) {
      results.appendChild(el('div', { class: 'tq-notlive' }, [el('p', { text: T.err.NO_OFFERS }),
        el('a', { class: 'tq-btn', href: '#ipmi-pedido', text: T.f.writeUs })]));
      results.focus();
      return;
    }
    var head = el('div', { class: 'tq-rhead' }, [
      el('h3', { text: T.f.found.replace('{n}', state.offers.length) }),
      (function () {
        var s = el('select', { 'aria-label': T.f.sortBy });
        s.appendChild(el('option', { value: 'cover', text: T.f.sortCover }));
        s.appendChild(el('option', { value: 'price', text: T.f.sortPrice }));
        s.value = state.sort;
        s.addEventListener('change', function () { state.sort = s.value; renderResults(); });
        return s;
      })(),
    ]);
    results.appendChild(head);
    var list = state.offers.slice().sort(function (a, b) {
      if (state.sort === 'price') return (a.price ? a.price.amount : 1e9) - (b.price ? b.price.amount : 1e9);
      return medical(b) - medical(a) || (a.price ? a.price.amount : 0) - (b.price ? b.price.amount : 0);
    });
    list.forEach(function (o) { results.appendChild(card(o)); });
    results.appendChild(el('p', { class: 'tq-disc', text: T.f.disclosure }));
    results.focus();
  }

  function card(o) {
    var cur = o.guaranteeCurrency || (o.price && o.price.currency) || 'EUR';
    var rows = KEY.map(function (slugs) {
      var x = g(o, slugs); if (!x) return null;
      var v = fmtG(x[1], cur); if (v === null) return null;
      var cell = el('td', { text: v });
      if (x[1].franchiseDetails) cell.appendChild(el('small', { text: x[1].franchiseDetails }));
      return el('tr', { class: x[1].state === 'not_available' ? 'tq-no' : '' }, [el('th', { scope: 'row', text: label(x[0]) }), cell]);
    }).filter(Boolean);
    var img = o.insurer.iconUrl || o.insurer.logoUrl;
    var price = o.price ? (o.price.isStartingPrice ? T.f.from + ' ' : '') + fmtMoney(o.price.amount, o.price.currency) : '—';
    var btn = el('button', { type: 'button', class: 'tq-btn tq-buy', text: T.f.choose });
    btn.addEventListener('click', function () { buy(o, btn); });
    var docs = el('p', { class: 'tq-docs' });
    if (o.documents && o.documents.ipidUrl) docs.appendChild(el('a', { href: o.documents.ipidUrl, target: '_blank', rel: 'noopener nofollow', text: T.f.ipid }));
    if (o.documents && o.documents.cgvUrl) docs.appendChild(el('a', { href: o.documents.cgvUrl, target: '_blank', rel: 'noopener nofollow', text: T.f.terms }));
    var hl = el('div', { class: 'tq-hl' });
    if (o.highlights && o.highlights.included && o.highlights.included.length) {
      hl.appendChild(el('ul', null, o.highlights.included.slice(0, 4).map(function (t) { return el('li', { text: t }); })));
    }
    if (o.highlights && o.highlights.excluded && o.highlights.excluded.length) {
      hl.appendChild(el('ul', { class: 'tq-ex' }, o.highlights.excluded.slice(0, 3).map(function (t) { return el('li', { text: t }); })));
    }
    return el('article', { class: 'tq-card' }, [
      el('div', { class: 'tq-ctop' }, [
        img ? el('img', { src: img, alt: '', width: '48', height: '48', loading: 'lazy' }) : null,
        el('div', null, [el('h4', { text: o.name || o.insurer.name || '' }),
          el('p', { class: 'tq-ins', text: T.f.underwritten.replace('{insurer}', o.insurer.name || '—') })]),
        el('div', { class: 'tq-price' }, [el('strong', { text: price }), el('span', { text: T.f.total })]),
      ]),
      rows.length ? el('table', { class: 'tq-gt' }, [el('tbody', null, rows)]) : null,
      hl, docs, btn,
    ]);
  }

  function buy(o, btn) {
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = T.f.opening;
    var clickRef = null;
    try { var q = new URLSearchParams(location.search); clickRef = q.get('gclid') || q.get('gbraid') || q.get('wbraid'); } catch (e) {}
    track('travel_offer_click', { insurer: o.insurer.name, value: o.price && o.price.amount, currency: o.price && o.price.currency });
    sendToCrm('offer_clicked', { insurer: o.insurer.name, value: o.price && o.price.amount, currency: o.price && o.price.currency });
    var body = { sessionId: state.sessionId, trip: state.trip, offerId: o.id, language: lang };
    if (clickRef) body.clickRef = clickRef;
    api('/api/travel/link', body).then(function (j) {
      if (j._status === 200 && j.url) {
        track('begin_checkout', { currency: o.price && o.price.currency, value: o.price && o.price.amount, items: [{ item_name: o.name || o.insurer.name, item_brand: o.insurer.name }] });
        btn.disabled = false; btn.textContent = old;
        openCheckout(j.embedUrl || j.url, j.url);
      } else { btn.disabled = false; btn.textContent = old; err(j._status === 503 ? 'NOT_LIVE' : j.error); }
    }).catch(function () { btn.disabled = false; btn.textContent = old; err('generic'); });
  }

  // ---------- checkout window ----------
  var css = el('style', { text:
    '.tq-modal{position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;background:rgba(17,24,39,.6);padding:24px}' +
    '.tq-modal.tq-open{display:flex}' +
    '.tq-mbox{display:flex;flex-direction:column;width:100%;max-width:1000px;height:92vh;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.25)}' +
    '.tq-mbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-bottom:1px solid #EBE9E8}' +
    '.tq-mbar strong{display:block;font-size:14px;color:#292929}.tq-mbar small{display:block;font-size:12px;color:#6b6b6b}' +
    '.tq-mact{display:flex;align-items:center;gap:12px;flex-shrink:0}.tq-mact a{font-size:12px;font-weight:600;color:#292929}' +
    '.tq-mclose{font:inherit;font-size:14px;font-weight:600;border:0;border-radius:999px;padding:8px 18px;background:#292929;color:#fff;cursor:pointer}' +
    '.tq-modal iframe{flex:1;width:100%;border:0}' +
    '@media (max-width:640px){.tq-modal{padding:0}.tq-mbox{height:100dvh;max-width:none;border-radius:0}.tq-mbar small,.tq-mact a{display:none}}' });
  document.head.appendChild(css);
  var frame = el('iframe', { title: M[0], allow: 'payment *; clipboard-write' });
  var newTab = el('a', { href: '#', target: '_blank', rel: 'noopener', text: M[3] });
  var closeBtn = el('button', { type: 'button', class: 'tq-mclose', text: M[2] });
  var modal = el('div', { class: 'tq-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': M[0] }, [
    el('div', { class: 'tq-mbox' }, [
      el('div', { class: 'tq-mbar' }, [el('div', null, [el('strong', { text: M[0] }), el('small', { text: M[1] })]), el('div', { class: 'tq-mact' }, [newTab, closeBtn])]),
      frame,
    ]),
  ]);
  document.body.appendChild(modal);
  var lastFocus = null;
  // Phone back button closes the checkout window instead of leaving the page.
  var histLen = 0;
  function loadFrame(src) {
    try { frame.contentWindow.location.replace(src); } catch (e) { frame.src = src; }
  }
  function openCheckout(embedUrl, url) {
    lastFocus = document.activeElement;
    loadFrame(embedUrl);
    try {
      var st = Object.assign({}, history.state || {}, { tqCheckout: true });
      history.pushState(st, '');
      histLen = history.length;
    } catch (e) { histLen = 0; }
    newTab.href = url;
    modal.classList.add('tq-open');
    document.documentElement.style.overflow = 'hidden';
    closeBtn.focus();
  }
  function closeCheckout(fromHistory) {
    if (!modal.classList.contains('tq-open')) return;
    modal.classList.remove('tq-open');
    loadFrame('about:blank');
    document.documentElement.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    var len = histLen;
    histLen = 0;
    if (fromHistory !== true && len && history.state && history.state.tqCheckout && history.length === len) history.back();
  }
  closeBtn.addEventListener('click', function () { closeCheckout(); });
  window.addEventListener('popstate', function () { closeCheckout(true); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('tq-open')) closeCheckout(); });

  // ---------- events from the HelloSafe checkout (sale confirmed) ----------
  window.addEventListener('message', function (event) {
    if (event.origin !== 'https://hellosafe.com') return;
    var msg = event.data;
    if (!msg || msg.type !== 'hellosafe:embed:event' || !msg.name) return;
    var data = msg.data || {};
    if (msg.name === 'sale_confirmed') sendToCrm('sale_confirmed', data);
    track('hellosafe_' + msg.name, data);
    // A confirmed sale also goes out as GA4's standard "purchase" event (key event, revenue).
    if (msg.name === 'sale_confirmed') {
      var value = Number(pick(data, ['amount', 'value', 'price', 'total', 'premium']));
      var currency = pick(data, ['currency', 'currencyCode', 'currency_code']);
      var orderId = pick(data, ['orderNumber', 'order_number', 'orderId', 'order_id', 'reference', 'saleId', 'sale_id', 'id']);
      var insurer = pick(data, ['insurer', 'insurerName', 'insurer_name', 'provider']);
      var item = { item_name: 'Travel insurance', item_category: (state.trip && state.trip.intent) || 'travel' };
      if (insurer) item.item_brand = String(insurer);
      var p = { items: [item] };
      if (orderId) p.transaction_id = String(orderId);
      if (isFinite(value)) p.value = value;
      if (currency) p.currency = String(currency).toUpperCase();
      track('purchase', p);
    }
  });

  // Comparator funnel in the CRM (admin.adlerrochefort.com → Site visits), cookie-free and without personal
  // data, linked to this page view by ar-analytics-tracker.js (window.arVisit; absent when opted out).
  function sendToCrm(name, data) {
    if (['quote_viewed', 'offer_clicked', 'sale_confirmed'].indexOf(name) === -1) return;
    if (!window.arVisit || location.hostname.replace(/^www\./, '') !== 'adlerrochefort.com') return;
    var body = JSON.stringify({
      action: 'widget-event', event: name, visitId: window.arVisit.visitId, sessionId: window.arVisit.sessionId,
      path: location.pathname, url: location.href, tripType: (state.trip && state.trip.intent) || root.getAttribute('data-intent') || '', data: data || {}
    });
    var url = 'https://admin.adlerrochefort.com/api/site-track';
    try {
      if (name === 'sale_confirmed' && navigator.sendBeacon) { navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' })); return; }
      fetch(url, { method: 'POST', body: body, keepalive: true, mode: 'cors', headers: { 'Content-Type': 'text/plain' } }).catch(function () {});
    } catch (e) {}
  }
  function pick(d, keys) {
    for (var i = 0; i < keys.length; i++) {
      var v = d[keys[i]];
      if (v !== undefined && v !== null && v !== '') return v;
    }
    return undefined;
  }
})();
