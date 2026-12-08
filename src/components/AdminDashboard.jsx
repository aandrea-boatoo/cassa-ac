import { useMemo } from 'react';
import { Row, Col, Card, Table, Badge } from 'react-bootstrap';
import { Wallet, Banknote, Clock } from 'lucide-react';

export default function AdminDashboard({ gruppi, movimenti }) {
    const {
        riepilogoGruppi,
        totaleEntrate,
        totaleUscite,
        totalePreventiviNetto,
        totaleSaldoEffettivo,
        totaleLiquidita,
        totalePrevisionale,
        totalePreventiviCount,
    } = useMemo(() => {
        let accEntrate = 0;
        let accUscite = 0;
        let accPreventiviNetto = 0;
        let accSaldoEffettivo = 0;
        let accLiquidita = 0;
        let accPrevisionale = 0;
        let accPreventiviCount = 0;

        const righe = gruppi.map((g) => {
            const movGruppo = movimenti.filter((m) => m.gruppoId === g.id);
            const effettivi = movGruppo.filter((m) => m.stato === 'effettivo');
            const preventivi = movGruppo.filter((m) => m.stato === 'preventivo');

            // 0. Budget iniziale del gruppo (supporta sia camelCase che snake_case)
            const budgetIniziale = Number(g.budgetIniziale ?? g.budget_iniziale ?? 0);

            // 1. Entrate effettive
            const entrate = effettivi
                .filter((m) => m.tipo === 'entrata')
                .reduce((acc, m) => acc + m.importo, 0);

            // 2. Uscite effettive (inclusi gli anticipi da rimborsare)
            const uscite = effettivi
                .filter((m) => m.tipo === 'uscita')
                .reduce((acc, m) => acc + m.importo, 0);

            // 3. Saldo effettivo (Budget iniziale + Entrate - Uscite, toglie anche gli anticipi)
            const saldoEffettivo = budgetIniziale + entrate - uscite;

            // 4. Anticipi ancora da saldare per questo gruppo
            const anticipiDaSaldare = effettivi
                .filter((m) => m.tipo === 'uscita' && m.rimborsoA && !m.rimborsato)
                .reduce((acc, m) => acc + m.importo, 0);

            // 5. Liquidità (soldi fisicamente presenti in cassa senza togliere gli anticipi non saldati)
            const liquidita = saldoEffettivo + anticipiDaSaldare;

            // 6. Preventivi (saldo netto dei preventivi)
            const preventiviNetto = preventivi.reduce(
                (acc, m) => (m.tipo === 'entrata' ? acc + m.importo : acc - m.importo),
                0
            );

            // 7. Previsionale (Saldo effettivo +/– preventivi)
            const previsionale = saldoEffettivo + preventiviNetto;

            accEntrate += entrate;
            accUscite += uscite;
            accPreventiviNetto += preventiviNetto;
            accSaldoEffettivo += saldoEffettivo;
            accLiquidita += liquidita;
            accPrevisionale += previsionale;
            accPreventiviCount += preventivi.length;

            return {
                id: g.id,
                nome: g.nome,
                entrate,
                uscite,
                preventiviNetto,
                saldoEffettivo,
                liquidita,
                previsionale,
                anticipiDaSaldare,
                numeroPreventivi: preventivi.length,
            };
        });

        return {
            riepilogoGruppi: righe,
            totaleEntrate: accEntrate,
            totaleUscite: accUscite,
            totalePreventiviNetto: accPreventiviNetto,
            totaleSaldoEffettivo: accSaldoEffettivo,
            totaleLiquidita: accLiquidita,
            totalePrevisionale: accPrevisionale,
            totalePreventiviCount: accPreventiviCount,
        };
    }, [gruppi, movimenti]);

    return (
        <div className="mb-4">
            {/* Schede riepilogative totali */}
            <Row className="g-3 mb-4">
                <Col xs={12} md={4}>
                    <Card className="border-0 shadow-sm h-100 border-start border-4 border-primary">
                        <Card.Body>
                            <div className="d-flex align-items-center justify-content-between text-muted small text-uppercase fw-semibold mb-1">
                                <span>Liquidità Totale in Busta</span>
                                <Banknote size={18} className="text-primary" />
                            </div>
                            <h3 className="fw-bold text-primary mb-0">
                                € {totaleLiquidita.toFixed(2)}
                            </h3>
                            <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                                Contanti fisici (non toglie gli anticipi da saldare)
                            </small>
                        </Card.Body>
                    </Card>
                </Col>

                <Col xs={12} md={4}>
                    <Card className="border-0 shadow-sm h-100 border-start border-4 border-success">
                        <Card.Body>
                            <div className="d-flex align-items-center justify-content-between text-muted small text-uppercase fw-semibold mb-1">
                                <span>Saldo Effettivo Totale</span>
                                <Wallet size={18} className="text-success" />
                            </div>
                            <h3
                                className={`fw-bold mb-0 ${totaleSaldoEffettivo >= 0 ? 'text-success' : 'text-danger'
                                    }`}
                            >
                                € {totaleSaldoEffettivo.toFixed(2)}
                            </h3>
                            <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                                Disponibilità reale (budget iniziale + movimenti, tolto anticipi)
                            </small>
                        </Card.Body>
                    </Card>
                </Col>

                <Col xs={12} md={4}>
                    <Card className="border-0 shadow-sm h-100 border-start border-4 border-warning">
                        <Card.Body>
                            <div className="d-flex align-items-center justify-content-between text-muted small text-uppercase fw-semibold mb-1">
                                <span>Previsionale Totale</span>
                                <Clock size={18} className="text-warning" />
                            </div>
                            <h3
                                className={`fw-bold mb-0 ${totalePrevisionale >= 0 ? 'text-warning' : 'text-danger'
                                    }`}
                            >
                                € {totalePrevisionale.toFixed(2)}
                            </h3>
                            <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                                {totalePreventiviCount > 0
                                    ? `Inclusi ${totalePreventiviCount} preventivi in attesa`
                                    : 'Nessun preventivo in sospeso'}
                            </small>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Tabella completa per singola cassa / gruppo (senza colonna budget iniziale) */}
            <Card className="border-0 shadow-sm">
                <Card.Header className="bg-white py-3">
                    <span className="fw-bold">Situazione Casse per Gruppo</span>
                </Card.Header>

                <Table responsive hover className="mb-0 align-middle">
                    <thead className="table-light small text-uppercase">
                        <tr>
                            <th>Gruppo</th>
                            <th className="text-end">Entrate</th>
                            <th className="text-end">Uscite</th>
                            <th className="text-end">Preventivi</th>
                            <th className="text-end">Saldo Effettivo</th>
                            <th className="text-end">Liquidità</th>
                            <th className="text-end">Previsionale</th>
                        </tr>
                    </thead>

                    <tbody>
                        {riepilogoGruppi.map((r) => (
                            <tr key={r.id}>
                                <td>
                                    <div className="fw-semibold text-nowrap">{r.nome}</div>
                                    {r.anticipiDaSaldare > 0 && (
                                        <Badge bg="warning" text="dark" style={{ fontSize: '0.68rem' }}>
                                            Da rimborsare: € {r.anticipiDaSaldare.toFixed(2)}
                                        </Badge>
                                    )}
                                </td>

                                <td className="text-end text-success text-nowrap">
                                    + € {r.entrate.toFixed(2)}
                                </td>

                                <td className="text-end text-danger text-nowrap">
                                    - € {r.uscite.toFixed(2)}
                                </td>

                                <td className="text-end text-nowrap">
                                    {r.numeroPreventivi === 0 ? (
                                        <span className="text-muted">—</span>
                                    ) : (
                                        <span
                                            className={
                                                r.preventiviNetto >= 0
                                                    ? 'text-success fw-medium'
                                                    : 'text-warning fw-medium'
                                            }
                                        >
                                            {r.preventiviNetto >= 0 ? '+' : '-'} €{' '}
                                            {Math.abs(r.preventiviNetto).toFixed(2)}
                                        </span>
                                    )}
                                </td>

                                <td
                                    className={`text-end fw-bold text-nowrap ${r.saldoEffettivo >= 0 ? 'text-success' : 'text-danger'
                                        }`}
                                >
                                    € {r.saldoEffettivo.toFixed(2)}
                                </td>

                                <td className="text-end fw-bold text-primary text-nowrap">
                                    € {r.liquidita.toFixed(2)}
                                </td>

                                <td
                                    className={`text-end fw-semibold text-nowrap ${r.previsionale >= 0 ? 'text-dark' : 'text-danger'
                                        }`}
                                >
                                    € {r.previsionale.toFixed(2)}
                                </td>
                            </tr>
                        ))}
                    </tbody>

                    <tfoot className="table-light fw-bold">
                        <tr>
                            <td>TOTALE</td>
                            <td className="text-end text-success text-nowrap">
                                + € {totaleEntrate.toFixed(2)}
                            </td>
                            <td className="text-end text-danger text-nowrap">
                                - € {totaleUscite.toFixed(2)}
                            </td>
                            <td className="text-end text-nowrap">
                                {totalePreventiviNetto === 0 ? (
                                    <span className="text-muted">—</span>
                                ) : (
                                    <span>
                                        {totalePreventiviNetto >= 0 ? '+' : '-'} €{' '}
                                        {Math.abs(totalePreventiviNetto).toFixed(2)}
                                    </span>
                                )}
                            </td>
                            <td
                                className={`text-end text-nowrap ${totaleSaldoEffettivo >= 0 ? 'text-success' : 'text-danger'
                                    }`}
                            >
                                € {totaleSaldoEffettivo.toFixed(2)}
                            </td>
                            <td className="text-end text-primary text-nowrap">
                                € {totaleLiquidita.toFixed(2)}
                            </td>
                            <td
                                className={`text-end text-nowrap ${totalePrevisionale >= 0 ? 'text-dark' : 'text-danger'
                                    }`}
                            >
                                € {totalePrevisionale.toFixed(2)}
                            </td>
                        </tr>
                    </tfoot>
                </Table>
            </Card>
        </div>
    );
}