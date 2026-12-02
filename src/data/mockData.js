export const GRUPPI_INIZIALI = [
    {
        id: 'generale',
        nome: 'Cassa Generale (Riserva AC)',
        budgetIniziale: 1500,
        goalTitolo: null,
        goalTarget: 0,
    },
    {
        id: 'acr-elementari',
        nome: 'ACR elementari',
        budgetIniziale: 400,
        goalTitolo: 'Autofinanziamento Campo Estivo ACR',
        goalTarget: 600,
    },
    {
        id: 'acr-medie',
        nome: 'ACR medie',
        budgetIniziale: 400,
        goalTitolo: 'Autofinanziamento Campo Estivo ACR',
        goalTarget: 600,
    },
    {
        id: 'neonati',
        nome: 'Neonati',
        budgetIniziale: 300,
        goalTitolo: 'Torte e Mercatino per GMG / Uscita',
        goalTarget: 450,
    },
    {
        id: 'pargoli',
        nome: 'Pargoli',
        budgetIniziale: 300,
        goalTitolo: 'Torte e Mercatino per GMG / Uscita',
        goalTarget: 450,
    },
    {
        id: 'fenomeni',
        nome: 'Fenomeni',
        budgetIniziale: 300,
        goalTitolo: 'Torte e Mercatino per GMG / Uscita',
        goalTarget: 450,
    },
    {
        id: 'adulti',
        nome: 'Adulti',
        budgetIniziale: 250,
        goalTitolo: null,
        goalTarget: 0,
    }
];

export const MOVIMENTI_INIZIALI = [
    {
        id: 1,
        data: '2026-10-05',
        descrizione: 'Tesseramento parrocchiale (quota diocesana)',
        importo: 320,
        tipo: 'uscita', // 'entrata' | 'uscita'
        categoria: 'Amministrazione',
        gruppoId: 'generale',
        stato: 'effettivo', // 'effettivo' | 'preventivo'
    },
    {
        id: 2,
        data: '2026-10-12',
        descrizione: 'Acquisto cartelloni, tempere e colla per festa del Ciao',
        importo: 48.50,
        tipo: 'uscita',
        categoria: 'Materiale attività',
        gruppoId: 'acr-elementari',
        stato: 'effettivo',
    },
    {
        id: 3,
        data: '2026-10-20',
        descrizione: 'Vendita torte domenica mattina',
        importo: 185,
        tipo: 'entrata',
        categoria: 'Autofinanziamento',
        gruppoId: 'acr-medie',
        stato: 'effettivo',
    },
    {
        id: 4,
        data: '2026-11-02',
        descrizione: 'Preventivo pulmino uscita invernale',
        importo: 220,
        tipo: 'uscita',
        categoria: 'Uscite / Campi',
        gruppoId: 'fenomeni',
        stato: 'preventivo',
    },
    {
        id: 5,
        data: '2026-11-15',
        descrizione: 'Offerte cena comunitaria',
        importo: 140,
        tipo: 'entrata',
        categoria: 'Autofinanziamento',
        gruppoId: 'pargoli',
        stato: 'effettivo',
    }
];