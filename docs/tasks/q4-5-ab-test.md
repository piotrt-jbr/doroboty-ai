# Q4.5 Experiment Architect: test A/B karty projektów w DoRoboty.ai

Plan testu (bez zmian w kodzie ani w zachowaniu aplikacji; FEATURES.md przejrzany, nie wymaga zmian). Testowana zmiana to karta dwóch projektów kandydata, którą zbudowałem w Case Forge (commit 53b24c2), połączona z North Starem i dźwigniami z Q4.4 (`docs/tasks/q4-4-north-star.md`).
Oznaczenia: **[F]** fakt ze źródeł case'u, **[Z]** moje założenie (nie mam danych o ruchu ani obecnych wynikach).

## 1. Hipoteza

**Skąd pomysł:** firmom trudno odczytać z aplikacji, co kandydat naprawdę zrobił **[F]**, a „Aplikuj jednym kliknięciem” zwiększyło liczbę aplikacji bez wzrostu liczby rozmów prowadzących dalej **[F]**. Supersprint wskazał kierunek „pokazać dowody wykonanej pracy”, a w prototypie powstała karta projektów.

**Jeśli** w widoku pracodawcy pokażemy przy każdej aplikacji kartę dwóch projektów kandydata (własny zakres, sposób sprawdzenia wyniku, czego kandydat nie robił sam, z oznaczeniem „konkret / ogólnik” i pytaniem do ogólników), **to** odsetek aplikacji z decyzją „kontynuuj” po pierwszej rozmowie (w ciągu 21 dni) **wzrośnie**, **ponieważ** pracodawca będzie zapraszał kandydatów na podstawie faktów, a nie stylu tekstu i wyniku dopasowania, więc więcej rozmów okaże się trafnych.

**Kogo dotyczy:** pracodawców (rekruterów i managerów) przeglądających aplikacje na oferty dla specjalistów AI. Pośrednio dotyczy też kandydatów, którzy dostają trafniejsze zaproszenia i szybszą decyzję. Wielkość efektu to założenie **[Z]**.

## 2. Warianty A i B

Zmieniam jedną rzecz: obecność karty projektów w widoku pracodawcy. Kandydat aplikuje tak samo w obu wariantach, a karta powstaje z jego CV i odpowiedzi w obu, ale pracodawca widzi ją tylko w B.

|                     | A: obecna wersja                            | B: proponowana zmiana                                                                                                                       |
| ------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Lista aplikacji     | imię, etap, wynik dopasowania, streszczenie | to samo + znacznik „Konkrety X/6”                                                                                                           |
| Szczegóły kandydata | zakładki: Odpowiedź, CV                     | pierwsza zakładka „Projekty” (2 projekty × 3 pola, oznaczenia konkret/ogólnik, pytanie do ogólnika, link do portfolio), dalej Odpowiedź, CV |
| Akcje pracodawcy    | zaproś / odrzuć / kontynuuj                 | bez zmian                                                                                                                                   |

Znacznik na liście i zakładka to dwa miejsca, w których widać tę samą zmianę (tę samą kartę). Nie testuję ich osobno, bo znacznik bez karty nie miałby treści.

## 3. Losowy podział

- **Kto bierze udział:** wszystkie firmy z co najmniej jedną aktywną ofertą, które w czasie testu otrzymują aplikacje. Firmy dołączające w trakcie testu są losowane przy pierwszym wejściu w listę aplikacji.
- **Jednostka losowania: cała firma, nie pojedynczy rekruter ani aplikacja.** W jednej firmie kilka osób wspólnie ocenia tych samych kandydatów. Gdyby jedna osoba widziała kartę, a druga nie, warianty by się mieszały.
- **Jak losuję:** 50/50, deterministycznie, `hash(companyId + "exp-karta-projektow") mod 2`. Przypisanie trzymam jako flagę funkcji PostHog na poziomie grupy „firma”. Losowanie jest warstwowane według wielkości firmy (1 oferta / 2–5 / więcej niż 5), żeby duzi rekruterzy nie trafili przypadkiem do jednej grupy.
- **Stałość:** firma do końca testu zostaje przy wylosowanym wariancie, także na nowych ofertach. Oba warianty działają równocześnie przez cały czas.
- **Kontrola:** sprawdzam, czy proporcja firm i aplikacji w A/B nie odbiega od 50/50 (SRM). Duże odchylenie unieważnia wynik.
- Kandydat aplikujący do dwóch firm może trafić do obu wariantów. To nie przeszkadza, bo zmiana działa po stronie pracodawcy.

## 4. Metryki

### Główna: odsetek trafnych rozmów

- **Co liczę:** liczba aplikacji wysłanych w okresie zapisu, przy których pracodawca w ciągu 21 dni od wysłania oznaczył po pierwszej rozmowie „kontynuuj”, **podzielona przez** liczbę wszystkich aplikacji wysłanych w tym okresie do ofert firm z danego wariantu.
- **Kto jest w mianowniku:** wszystkie aplikacje, także nieprzejrzane, odrzucone bez rozmowy, bez decyzji po 21 dniach i wycofane. Liczą się jako „nie”, żeby wariant nie wyglądał lepiej tylko dlatego, że gorsze przypadki zniknęły z danych.
- **Skąd dane:** baza aplikacji, czyli zdarzenia `submittedAt`, `conversationAt`, `employerContinued` (te same co w North Star). PostHog służy tylko do przypisania wariantu i kontroli ekspozycji.
- **Czas:** zapis aplikacji przez 6 tygodni, potem 21 dni domknięcia okna dla ostatnich aplikacji. Wynik czytam dopiero po ok. 9 tygodniach.
- **Analiza:** różnica odsetków B − A z 95% przedziałem ufności liczonym z uwzględnieniem tego, że losowano firmy (np. błędy standardowe grupowane po firmie).
- **Związek z North Starem:** to dokładnie North Star („trafne rozmowy”) w przeliczeniu na wysłaną aplikację. Karta działa przez dźwignię 1 („dowody pracy”) i 3 („zaproszenia”).

### Metryki pomocnicze (diagnoza, nie decyzja)

- % przejrzanych aplikacji zaproszonych na rozmowę w ciągu 7 dni (dźwignia 3): zaproszone / przejrzane.
- Ekspozycja w B: % przejrzanych aplikacji, przy których otwarto zakładkę „Projekty” (PostHog). Jeśli prawie nikt jej nie otwiera, brak efektu nie obala hipotezy.

### Metryki ochronne (nie mogą się pogorszyć)

1. **Pusty „kontynuuj”:** % kontynuacji zakończonych odrzuceniem w następnym etapie (w ciągu 30 dni od „kontynuuj”). Ma nie wzrosnąć o więcej niż 2 pp.
2. **Czas decyzji:** mediana dni od wysłania aplikacji do pierwszej decyzji pracodawcy. Ma nie wzrosnąć o więcej niż 1 dzień, bo czytanie dodatkowej karty nie może spowalniać rekrutacji.
3. **Poprawność karty (AI):** w realnym produkcie kartę i oznaczenia przygotowuje AI z CV i odpowiedzi kandydata (w prototypie są to dane symulowane). Co tydzień 2 osoby z zespołu oceniają niezależnie i na ślepo losowe 50 kart z obu wariantów (karty powstają w A i B, choć w A pracodawca ich nie widzi). Porównują kartę z CV:
   - **zmyślony fakt:** liczba, rola albo wynik, którego nie ma w materiałach kandydata. Dopuszczam do 2% pól;
   - **trafność oznaczenia konkret/ogólnik:** zgodność z oceną ludzi co najmniej 85%;
   - **krzywda kandydata:** konkret oznaczony jako ogólnik. Liczę osobno, bo obniża szanse kandydata.
     Zadowolenie pracodawcy z karty nie jest tu miarą. Liczy się to, czy karta wiernie oddaje fakty.
4. **Koszt:** koszt AI na aplikację ma zostać w budżecie przyjętym przed testem **[Z]**.

### Ile danych potrzeba [Z]

Przyjmuję bazowy odsetek trafnych rozmów 10% i najmniejszą poprawę, dla której warto wdrożyć kartę: +3 pp (do 13%). Przy α = 0,05 i mocy 80% potrzeba ok. 1 800 aplikacji na wariant przy losowaniu pojedynczych aplikacji. Losowanie całych firm (średnio 20 aplikacji na firmę, ICC ≈ 0,05) mnoży tę liczbę ok. 2 razy, czyli potrzeba **ok. 3 500 aplikacji i ok. 175 firm na wariant**. Jeśli przez 6 tygodni nie zbierze się tylu aplikacji, wydłużam zapis albo uczciwie przyjmuję, że test wykryje tylko większy efekt. Wtedy przed startem zapisuję nowy minimalny efekt.

## 5. Po czym poznam, że zmiana pomogła

Decyzję podejmuję raz, po zebraniu zaplanowanej próby i domknięciu 21-dniowego okna. Nie zaglądam w wynik wcześniej, żeby zatrzymać test przy chwilowej przewadze B. Wcześniej przerywam tylko przy poważnym problemie z metryką ochronną, np. zmyślonych faktach powyżej 5%.

**Uznamy, że B pomogło, jeśli** odsetek trafnych rozmów w B będzie wyższy niż w A, a dolna granica 95% przedziału ufności różnicy będzie powyżej zera (spodziewam się ok. +3 pp), przy czym:

- pusty „kontynuuj” nie wzrośnie o więcej niż 2 pp,
- mediana czasu decyzji nie wydłuży się o więcej niż 1 dzień,
- zmyślone fakty będą na poziomie najwyżej 2% pól, a zgodność oznaczeń wyniesie co najmniej 85%,
- a podział nie będzie miał SRM.

**Zostaję przy A, jeśli:**

- przedział ufności wyklucza poprawę o 1 pp lub więcej (górna granica poniżej +1 pp), czyli karta nie daje wartego wdrożenia efektu, **albo**
- B poprawia metrykę główną, ale łamie którąkolwiek metrykę ochronną. Na przykład więcej „kontynuuj”, ale też więcej pustych kontynuacji oznacza wzrost na pokaz. Podobnie karta ze zmyślonymi faktami szkodzi kandydatom.

**Nie mam jeszcze podstaw do decyzji, jeśli** przedział ufności obejmuje zarówno zero, jak i +3 pp, albo ekspozycja na kartę w B jest niska (poniżej 30% przejrzanych aplikacji). Wtedy wydłużam test do pełnej mocy albo najpierw poprawiam widoczność karty i powtarzam test. Nie ogłaszam sukcesu.

## Założenia i ograniczenia

- Brak danych o ruchu, bazowym odsetku „kontynuuj”, ICC i średniej liczbie aplikacji na firmę. Wszystkie liczby z sekcji „Ile danych potrzeba” to **[Z]**.
- Okno 21 dni przejmuję z North Star **[Z]**. W `journeys.json` rozmowy odbywają się ok. 4 dni po wysłaniu, więc te dane nie wyznaczają realnego okna.
- Prototyp jest symulacją z danymi fikcyjnymi **[F]**. Test wymaga wdrożenia karty na prawdziwym portalu z generowaniem przez AI. Ten plan go nie uruchamia.
