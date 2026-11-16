# Q4.4 Case Navigator: North Star dla DoRoboty.ai

Notatka produktowa (nie zmienia kodu ani zachowania; FEATURES.md przejrzane, bez zmian). Treść poniżej jest zgodna z tekstem zgłoszenia.
Oznaczenia: **[F]** fakt ze źródeł case'u, **[Z]** moje założenie do sprawdzenia na danych.

## 1. Użytkownik

DoRoboty.ai pomaga firmom zatrudniającym specjalistów AI i kandydatom osiągnąć rozmowę rekrutacyjną, po której obie strony chcą iść dalej. Kandydat chce zrozumieć, czego firma naprawdę potrzebuje, pokazać, co faktycznie zrobił, i dostać decyzję. Pracodawca chce odróżnić kandydatów po rzeczywistej pracy, a nie po stylu tekstu.

## 2. Gra: transakcje

DoRoboty.ai to dwustronny marketplace — wartość powstaje dopiero przy dopasowaniu konkretnej oferty i konkretnego kandydata. Nie zarabiamy na czasie w portalu (gra uwagi), a sprawne wysłanie aplikacji (gra produktywności) już raz okazało się pułapką: „Aplikuj jednym kliknięciem” zwiększyło liczbę aplikacji, ale nie liczbę rozmów prowadzących dalej **[F]**.

## 3. North Star: trafne rozmowy tygodniowo

Liczba aplikacji wysłanych w danym tygodniu, w których pracodawca w ciągu 21 dni od wysłania oznaczył po pierwszej rozmowie decyzję „kontynuuj”.

- **Dla kogo:** wszystkie aktywne oferty i kandydaci; jedno zdarzenie = postęp dla obu stron naraz.
- **Jak liczę:** kohorta tygodnia wysłania aplikacji; unikalne aplikacje z decyzją „kontynuuj” najpóźniej 21 dni po wysłaniu; aplikacje wycofane przed rozmową się nie liczą; wynik tygodnia jest ostateczny po 21 dniach. Okno 21 dni to założenie **[Z]** — docelowo ustalę je tak, by obejmowało ok. 90% decyzji w danych.
- **Dlaczego pokazuje wartość:** „kontynuuj” oznacza, że firma uznała kandydata za trafnego, a kandydat zrobił realny postęp. Case sam definiuje poprawę jako więcej rozmów, po których firma zaprasza dalej **[F]**.
- Liczbę na aktywną ofertę obserwuję tylko diagnostycznie, żeby wzrost nie wynikał z samego przybywania ofert.
- Źródło w prototypie: pola `submittedAt`, `conversationAt`, `employerContinued` w `docs/case/baseline/journeys.json` oraz etapy decyzji pracodawcy EMP-09 **[F]**.

## 4. Dlaczego leading

Jeśli North Star się poprawia, spodziewamy się później więcej zatrudnień w ciągu 60–90 dni i częstszego publikowania kolejnych ofert przez te same firmy, ponieważ firma, która dostaje trafne rozmowy, zamyka rekrutacje i ma powód wrócić z następną rolą, a kandydaci, którzy przechodzą dalej, wracają i polecają portal. To hipoteza **[Z]** — sprawdzę, czy kohorty z większą liczbą kontynuacji mają później więcej zatrudnień i ponownych ofert.

## 5. Dźwignie

1. **Dowody pracy:** % wysłanych aplikacji z co najmniej jednym konkretnym dowodem pracy (projekt z rolą kandydata, wynikiem i linkiem/próbką) — ma **rosnąć**.
   - Związek: firmom trudno odczytać ważne doświadczenie z aplikacji **[F]**; konkret pozwala trafniej zaprosić **[Z]**.
   - Zmiana: karta dwóch projektów kandydata i znacznik „Konkrety” w widoku pracodawcy (mój prototyp z Case Forge, realizuje decyzję z Supersprintu); AI porządkuje fakty z CV zamiast pisać ładny tekst.
2. **Jasne wymagania:** % aktywnych ofert z 3 najważniejszymi wymaganiami zatwierdzonymi przez firmę — ma **rosnąć**.
   - Związek: dopracowane ogłoszenie może pomijać to, na czym firmie naprawdę zależy **[F]**; jasne wymagania = lepsza samoselekcja kandydatów **[Z]**.
   - Zmiana: obowiązkowe pole „3 kluczowe wymagania” w kreatorze oferty, widoczne dla kandydata przy aplikowaniu.
3. **Zaproszenia:** % przejrzanych aplikacji zaproszonych na rozmowę w ciągu 7 dni — ma **rosnąć**.
   - Związek: bez zaproszenia nie ma rozmowy, więc nie ma „kontynuuj”.
   - Zmiana: sortowanie i filtr po dowodach pracy na liście pracodawcy, zestawienie wymagań z kartą projektów.
4. **Czas decyzji:** mediana dni od wysłania aplikacji do pierwszej decyzji pracodawcy — ma **spadać**.
   - Związek: szybsza decyzja = więcej rozmów w oknie i mniej utraconych kandydatów **[Z]**; chroni też doświadczenie kandydata.
   - Zmiana: szybkie akcje statusu, przypomnienia o aplikacjach bez decyzji, informacja dla kandydata o etapie.

### Metryki ochronne

Metryka ochronna to liczba, której nie poprawiamy — pilnujemy tylko, żeby się nie pogorszyła, gdy rośnie North Star. Działa jak bezpiecznik przed wzrostem „na pokaz”.

- **Pusty „kontynuuj”** (% kontynuacji, które w następnym etapie kończą się odrzuceniem) — nie może rosnąć. Chroni przed klikaniem „kontynuuj” na wyrost, przez które kandydaci tracą czas.
- **Zatrudnienia na aktywną ofertę** (w ciągu 90 dni) — nie mogą spadać. Chroni przed sytuacją, w której kontynuacji jest więcej, ale rekrutacje nie są trafniejsze.

Liczba aplikacji i wynik dopasowania tekstu są tylko pomocnicze — w case'ie rosły bez poprawy wyniku **[F]**.

## 6. Wnioski z rozmowy z AI

AI zgłosiło m.in. zastrzeżenia: wskaźnik „na ofertę” rośnie, gdy ubywa ofert; „kontynuuj” da się zawyżyć; bez okna czasowego każdy policzy inaczej; trzeba wykazać korzyść także dla kandydata; to, że metryka jest leading, nie jest udowodnione.

Na początku za główną metrykę uważałem liczbę aplikacji albo rozmów na ofertę. Rozmowa z AI pokazała mi, że obie da się poprawić bez korzyści dla użytkowników, dlatego wybrałem liczbę decyzji „kontynuuj” w stałym oknie 21 dni. „Kontynuuj” to jednak tylko kliknięcie pracodawcy, więc dodałem metryki ochronne: odsetek pustych kontynuacji i zatrudnienia na ofertę.

## Założenia

- Okno 21 dni i horyzont 60–90 dni przyjęte bez danych **[Z]**. W `journeys.json` wszystkie rozmowy odbywają się ok. 4 dni po wysłaniu, więc te dane nie pozwalają wyznaczyć realnego okna.
- Decyzja z Supersprintu: „pokazać dowody wykonanej pracy kandydata” (karta projektów z Case Forge) — potwierdzona przez autora notatki 2026-11-16 **[F]**.
- Dane case'u są fikcyjne i nie dowodzą skuteczności produktu **[F]**.
