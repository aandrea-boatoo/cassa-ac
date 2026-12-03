import { useMemo, useState } from 'react';
import { Card, Table, Badge, Button } from 'react-bootstrap';
import { HandCoins, CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function RimborsiTable({
    movimenti,
    setMovimenti,
    gruppi,
    ruoloAttivo,
}) {
    const [salvataggioKey, setSalvataggioKey] = useState(null);
    const isAdmin = ruoloAttivo === 'admin';

    // Raggruppa i movimenti da rimborsare per (Persona + Cassa)
    const riepilogoRimborsi = useMemo(() => {
        const daRimborsare = movimenti.filter(
            (m) =>
                m.tipo === 'uscita' &&
                m.stato === 'effettivo' &&
                m.rimborsoA &&
                !m.rimborsato &&
                (isAdmin || m.gruppoId === ruoloAttivo)
        );

        const mappa = {};

        daRimborsare.forEach((m) => {
            const persona = m.rimborsoA.trim();
            const chiave = `${persona.toLowerCase()}__${m.gruppoId}`;

            if (!mappa[chiave]) {
                mappa[chiave] = {
                    chiave,
                    persona,
                    gruppoId: m.gruppoId,
                    totale: 0,
                    idsMovimenti: [],
                    dettagli: [],
                };
            }

            mappa[chiave].totale += m.importo;
            mappa[chiave].idsMovimenti.push(m.id);
            mappa[chiave].dettagli.push(`${m.descrizione} (€ ${m.importo.toFixed(2)})`);
        });

        return Object.values(mappa).sort((a, b) => b.totale - a.totale);
    }, [movimenti, isAdmin, ruoloAttivo]);

    // Nasconde il riquadro se non ci sono rimborsi in sospeso
    if (riepilogoRimborsi.length === 0) return null;

    const handleSegnaRimborsato = async (gruppoRimborso) => {
        const conferma = window.confirm(
            `Confermi di aver restituito € ${gruppoRimborso.totale.toFixed(2)} a ${gruppoRimborso.persona}?`
        );
        if (!conferma) return;

        setSalvataggioKey(gruppoRimborso.chiave);

        const { error } = await supabase
            .from('movimenti')
            .update({ rimborsato: true })
            .in('id', gruppoRimborso.idsMovimenti);

        setSalvataggioKey(null);

        if (error) {
            alert('Errore durante l\'aggiornamento del rimborso: ' + error.message);
            return;
        }

        setMovimenti((prev) =>
            prev.map((m) =>
                gruppoRimborso.idsMovimenti.includes(m.id)
                    ? { ...m, rimborsato: true }
                    : m
            )
        );
    };

    return (
        <Card className="border-0 shadow-sm mb-4 border-start border-4 border-warning">
            <Card.Header className="bg-white py-3 d-flex align-items-center justify-content-between">
                <span className="fw-bold d-flex align-items-center gap-2">
                    <HandCoins size={20} className="text-warning" />
                    <span>Rimborsi da Effettuare</span>
                </span>
                <Badge bg="warning" text="dark">
                    {riepilogoRimborsi.length} in sospeso
                </Badge>
            </Card.Header>

            <Table responsive hover className="mb-0 align-middle">
                <thead className="table-light small text-uppercase">
                    <tr>
                        <th>Persona da rimborsare</th>
                        <th>Preleva da cassa</th>
                        <th className="d-none d-md-table-cell">Spese anticipate</th>
                        <th className="text-end">Totale</th>
                        {isAdmin && <th className="text-end">Azione</th>}
                    </tr>
                </thead>
                <tbody>
                    {riepilogoRimborsi.map((r) => {
                        const nomeGruppo =
                            gruppi.find((g) => g.id === r.gruppoId)?.nome || r.gruppoId;

                        return (
                            <tr key={r.chiave}>
                                <td className="fw-bold">{r.persona}</td>

                                <td>
                                    <Badge bg="light" text="dark" className="border">
                                        {nomeGruppo}
                                    </Badge>
                                </td>

                                <td className="d-none d-md-table-cell small text-muted">
                                    {r.dettagli.join(' • ')}
                                </td>

                                <td className="text-end fw-bold text-danger text-nowrap">
                                    € {r.totale.toFixed(2)}
                                </td>

                                {isAdmin && (
                                    <td className="text-end text-nowrap">
                                        <Button
                                            size="sm"
                                            variant="outline-success"
                                            disabled={salvataggioKey === r.chiave}
                                            onClick={() => handleSegnaRimborsato(r)}
                                            className="d-inline-flex align-items-center gap-1"
                                        >
                                            <CheckCircle2 size={15} />
                                            <span>
                                                {salvataggioKey === r.chiave ? 'Salvataggio...' : 'Saldato'}
                                            </span>
                                        </Button>
                                    </td>
                                )}
                            </tr>
                        );
                    })}
                </tbody>
            </Table>
        </Card>
    );
}