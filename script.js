let edytowanaKarta = null;
let edytowanyKanban = null;

function aktywnaSekcja() {
    return document.querySelector('.sekcja.aktywna');
}

function zmienKategorie(id) {
    zamknijFormularz();
    aktywnaSekcja().classList.remove('aktywna');
    document.getElementById(id).classList.add('aktywna');
}

function pokazFormularz() {
    edytowanaKarta = null;
    aktywnaSekcja().querySelector('form').reset();
    aktywnaSekcja().querySelector('.formularz').classList.add('widoczny');
}

function zamknijFormularz() {
    aktywnaSekcja().querySelector('.formularz').classList.remove('widoczny');
    edytowanaKarta = null;
}

function przycisk(nazwa, akcja) {
    let b = document.createElement('button');
    b.textContent = nazwa;
    b.onclick = akcja;
    return b;
}

function zapisz(event, rodzaj) {
    event.preventDefault();
    let pola = new FormData(event.target);
    let kolumna, tekst;

    if (rodzaj === 'wizyty') {
        kolumna = 'listaWizyt';
        tekst = `Data: ${pola.get('data').replace('T', ' ')}\nMiejsce: ${pola.get('miejsce')}\nOpis: ${pola.get('opis')}`;
    } else if (rodzaj === 'suplementy') {
        kolumna = 'listaSuplementow';
        tekst = `Nazwa: ${pola.get('nazwa')}\nDawka: ${pola.get('dawka')}\nGodzina: ${pola.get('godzina')}\nOpis: ${pola.get('opis')}`;
    } else {
        kolumna = pola.get('typ') === 'posilek' ? 'posilki' : pola.get('typ');
        tekst = pola.get('opis');
    }

    if (edytowanaKarta) edytowanaKarta.remove();
    let karta = document.createElement('div');
    karta.className = 'karta';
    karta.textContent = tekst;
    karta.dane = Object.fromEntries(pola);

    let edycja = przycisk('Edytuj', () => edytuj(karta));
    karta.append(edycja, przycisk('Usuń', () => karta.remove()));

    if (rodzaj !== 'dieta') {
        let archiwizuj = przycisk('Przenieś do byłych', () => {
            let id = rodzaj === 'wizyty' ? 'byleWizyty' : 'byleSuplementy';
            document.getElementById(id).append(karta);
            edycja.remove();
            archiwizuj.remove();
        });
        karta.append(archiwizuj);
    }

    document.getElementById(kolumna).append(karta);
    event.target.reset();
    zamknijFormularz();
}

function edytuj(karta) {
    pokazFormularz();
    edytowanaKarta = karta;
    let formularz = aktywnaSekcja().querySelector('form');
    for (let [nazwa, wartosc] of Object.entries(karta.dane)) {
        formularz.elements[nazwa].value = wartosc;
    }
}

function pokazFormularzKanban(karta = null) {
    edytowanyKanban = karta;
    document.getElementById('formularzKanban').hidden = false;
    document.getElementById('opisKanban').value = karta ? karta.firstChild.textContent : '';
}

function zamknijFormularzKanban() {
    let formularz = document.getElementById('formularzKanban');
    formularz.hidden = true;
    formularz.reset();
    edytowanyKanban = null;
}

function dodajZadanieKanban(event) {
    event.preventDefault();
    let opis = document.getElementById('opisKanban').value.trim();
    if (!opis) return;

    if (edytowanyKanban) {
        edytowanyKanban.firstChild.textContent = opis;
    } else {
        let karta = document.createElement('div');
        karta.className = 'kanban-zadanie';
        karta.textContent = opis;
        let przyciski = document.createElement('div');
        przyciski.className = 'kanban-przyciski';
        przyciski.append(
            przycisk('←', () => przesunKarte(karta, -1)),
            przycisk('→', () => przesunKarte(karta, 1)),
            przycisk('Edytuj', () => pokazFormularzKanban(karta)),
            przycisk('Usuń', () => karta.remove())
        );
        karta.append(przyciski);
        document.getElementById('kanban-zalecenia').append(karta);
    }
    zamknijFormularzKanban();
}

function przesunKarte(karta, kierunek) {
    let kolumny = ['kanban-zalecenia', 'kanban-wtrakcie', 'kanban-wykonane'];
    let index = kolumny.indexOf(karta.parentElement.id) + kierunek;
    if (index >= 0 && index < kolumny.length) {
        document.getElementById(kolumny[index]).append(karta);
    }
}

function zapiszDane() {
    let dane = {
        karty: [...document.querySelectorAll('.karta')].map(k => ({
            sekcja: k.closest('.sekcja').id,
            kolumna: k.parentElement.id,
            pola: k.dane
        })),
        zadania: [...document.querySelectorAll('.kanban-zadanie')].map(k => ({
            opis: k.firstChild.textContent,
            kolumna: k.parentElement.id
        }))
    };

    localStorage.setItem('planer', JSON.stringify(dane));
}

let dane = JSON.parse(localStorage.getItem('planer'));

if (dane) {
    dane.karty.forEach(k => {
        let form = document.querySelector('#' + k.sekcja + ' form');

        for (let pole in k.pola)
            form.elements[pole].value = k.pola[pole];

        form.dispatchEvent(new Event('submit', {cancelable: true}));

        if (k.kolumna.startsWith('byle')) {
            let id = k.sekcja === 'wizyty' ? 'listaWizyt' : 'listaSuplementow';
            document.getElementById(id).lastElementChild.lastElementChild.click();
        }
    });

    dane.zadania.forEach(z => {
        document.getElementById('opisKanban').value = z.opis;
        document.getElementById('formularzKanban')
            .dispatchEvent(new Event('submit', {cancelable: true}));

        let karta = document.getElementById('kanban-zalecenia').lastElementChild;
        document.getElementById(z.kolumna).append(karta);
    });
}

let obserwator = new MutationObserver(zapiszDane);

document.querySelectorAll('.kolumna, .kanban-kolumna').forEach(k => {
    obserwator.observe(k, {childList: true, subtree: true, characterData: true});
});