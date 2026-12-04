import { useMemo, useState } from 'react';
import { format, parseISO, differenceInCalendarDays } from 'date-fns';
import { IconPlus, IconCar, IconAlertTriangle, IconMail, IconUsers, IconBallFootball } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { extractRecordId } from '@/services/livingAppsService';
import { DashboardGrid } from '@/components/DashboardGrid';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import { StatCardRow, StatCard } from '@/components/StatCard';
import { CalendarWidget, type CalendarEvent } from '@/components/widgets/CalendarWidget';
import { Button } from '@/components/ui/button';
import { useClock, gruss, namen } from '@/lib/polish';
import { countOf } from '@/config/plan';
import { tx, appLabel, dateFnsLocale } from '@/i18n';

type Filter = 'all' | 'ohne' | 'woche';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { mitglieder, spiele, fahrtangebote } = data;
  const crud = useEntityCrud(data);
  const enrichedFahrtangebote = crud.enriched.fahrtangebote;
  const clock = useClock();
  const [filter, setFilter] = useState<Filter>('all');

  const nowKey = format(clock, "yyyy-MM-dd'T'HH:mm");

  // Abgelaufene Spiele erscheinen nicht mehr
  const upcoming = useMemo(
    () => spiele
      .filter(s => (s.fields.spieltermin ?? '') >= nowKey)
      .sort((a, b) => (a.fields.spieltermin ?? '').localeCompare(b.fields.spieltermin ?? '')),
    [spiele, nowKey],
  );

  const offersBySpiel = useMemo(() => {
    const m = new Map<string, typeof fahrtangebote>();
    for (const f of fahrtangebote) {
      const id = extractRecordId(f.fields.spiel);
      if (!id) continue;
      m.set(id, [...(m.get(id) ?? []), f]);
    }
    return m;
  }, [fahrtangebote]);

  const seatsOf = (id: string) => (offersBySpiel.get(id) ?? []).reduce((n, f) => n + (f.fields.freie_plaetze ?? 0), 0);
  const gameName = (s: (typeof spiele)[number]) => `${s.fields.mannschaft ?? ''} – ${s.fields.gegner ?? ''}`;

  const ohne = upcoming.filter(s => !(offersBySpiel.get(s.record_id)?.length));
  const weekEnd = format(new Date(clock.getTime() + 7 * 86400000), "yyyy-MM-dd'T'23:59");
  const woche = upcoming.filter(s => (s.fields.spieltermin ?? '') <= weekEnd);
  const totalSeats = upcoming.reduce((n, s) => n + seatsOf(s.record_id), 0);

  const shown = filter === 'ohne' ? ohne : filter === 'woche' ? woche : upcoming;

  const events: CalendarEvent[] = shown.map(s => {
    const n = offersBySpiel.get(s.record_id)?.length ?? 0;
    const seats = seatsOf(s.record_id);
    return {
      id: s.record_id,
      start: s.fields.spieltermin ?? '',
      title: gameName(s),
      subtitle: n === 0 ? tx('Noch keine Fahrt') : tx`${countOf('fahrtangebote', n, appLabel('fahrtangebote'))} · ${seats} freie Plätze`,
      tone: n === 0 ? 'warning' : 'success',
    };
  });

  const newest = useMemo(
    () => [...enrichedFahrtangebote]
      .filter(f => upcoming.some(s => s.record_id === extractRecordId(f.fields.spiel)))
      .sort((a, b) => (b.createdat ?? '').localeCompare(a.createdat ?? '')),
    [enrichedFahrtangebote, upcoming],
  );

  // Dringend: Spiel in den nächsten 3 Tagen ohne Fahrtangebot
  const urgent = ohne.filter(s => {
    const d = s.fields.spieltermin ? parseISO(s.fields.spieltermin) : null;
    return d && differenceInCalendarDays(d, clock) <= 3;
  });

  const next = upcoming[0];
  const nextLabel = next?.fields.spieltermin
    ? format(parseISO(next.fields.spieltermin), 'EEEE, HH:mm', { locale: dateFnsLocale() })
    : '';
  const goOffer = () => { window.location.hash = '/intents/fahrt-anbieten'; };

  const contextLine = !next
    ? tx('Noch keine kommenden Spiele — lege das nächste Spiel an, damit Fahrten angeboten werden können.')
    : urgent.length > 0
      ? tx`Als Nächstes spielt ${gameName(next)} (${nextLabel}) — für ${namen(urgent.map(gameName), 2)} fehlt noch eine Mitfahrgelegenheit.`
      : tx`Als Nächstes spielt ${gameName(next)} (${nextLabel}) — ${seatsOf(next.record_id)} freie Plätze sind angeboten.`;

  const onSpielClick = (id: string) => {
    const r = spiele.find(s => s.record_id === id);
    if (r) crud.spiele.openDetail(r);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{contextLine}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={goOffer}><IconCar size={16} className="shrink-0" />{tx('Fahrt anbieten')}</Button>
          {crud.spiele.canWrite && (
            <Button variant="outline" onClick={() => crud.spiele.openCreate({})}>
              <IconPlus size={16} className="shrink-0" />{tx('Spiel anlegen')}
            </Button>
          )}
          {crud.mitglieder.canWrite && (
            <Button variant="outline" onClick={() => crud.mitglieder.openCreate({})}>
              <IconPlus size={16} className="shrink-0" />{tx('Mitglied anlegen')}
            </Button>
          )}
        </div>
      </div>

      <DashboardGrid
        variant="split"
        hero={urgent.length > 0 && (
          <HeroBanner
            icon={<IconAlertTriangle size={18} />}
            action={{ label: tx('Fahrt anbieten'), onClick: goOffer }}
          >
            <b>{namen(urgent.map(gameName), 2)}</b> {tx('steht in den nächsten Tagen an und hat noch kein Fahrtangebot.')}
          </HeroBanner>
        )}
        kpis={
          <StatCardRow>
            <StatCard
              title={tx('Spiele diese Woche')}
              value={woche.length}
              description={woche.length > 0 ? tx('In den nächsten 7 Tagen') : tx('Keine Spiele in den nächsten 7 Tagen')}
              icon={<IconBallFootball size={18} className="text-muted-foreground" />}
              onClick={() => setFilter(f => (f === 'woche' ? 'all' : 'woche'))}
              active={filter === 'woche'}
            />
            <StatCard
              title={tx('Ohne Fahrtangebot')}
              value={ohne.length}
              description={ohne.length > 0 ? tx('Kommende Spiele ohne Mitfahrgelegenheit') : tx('Alle Spiele haben Fahrten')}
              icon={<IconCar size={18} className="text-muted-foreground" />}
              tone={ohne.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilter(f => (f === 'ohne' ? 'all' : 'ohne'))}
              active={filter === 'ohne'}
            />
            <StatCard
              title={tx('Freie Plätze')}
              value={totalSeats}
              description={tx('Angeboten für kommende Spiele')}
              icon={<IconUsers size={18} className="text-muted-foreground" />}
              tone={totalSeats > 0 ? 'success' : 'default'}
            />
          </StatCardRow>
        }
        aside={
          <>
            <WorkList
              title={tx('Neue Fahrtangebote')}
              icon={<IconCar size={14} />}
              max={5}
              items={newest.map(f => ({
                id: f.record_id,
                title: `${f.fields.vorname ?? ''} ${f.fields.nachname ?? ''}`.trim(),
                secondLine: (
                  <span className="text-muted-foreground">
                    {f.spielName} · {f.fields.abfahrtsort} · {f.fields.freie_plaetze ?? 0} {tx('Plätze')}
                  </span>
                ),
                icon: <IconMail size={14} />,
                action: f.fields.email
                  ? { label: tx('E-Mail'), onClick: () => { window.location.href = `mailto:${f.fields.email}`; } }
                  : undefined,
              }))}
              onItemClick={id => {
                const r = enrichedFahrtangebote.find(f => f.record_id === id);
                if (r) crud.fahrtangebote.openDetail(r);
              }}
              empty={{ text: tx('Noch keine Fahrtangebote für kommende Spiele.'), action: { label: tx('Fahrt anbieten'), onClick: goOffer } }}
            />
            <WorkList
              title={appLabel('mitglieder')}
              icon={<IconUsers size={14} />}
              max={4}
              items={[...mitglieder].sort((a, b) => (b.createdat ?? '').localeCompare(a.createdat ?? '')).map(m => ({
                id: m.record_id,
                title: `${m.fields.vorname ?? ''} ${m.fields.nachname ?? ''}`.trim(),
                secondLine: <span className="text-muted-foreground">{tx('Nr.')} {m.fields.mitgliedsnummer}</span>,
                action: crud.mitglieder.canWrite ? { label: tx('Bearbeiten'), onClick: () => crud.mitglieder.openEdit(m) } : undefined,
              }))}
              onItemClick={id => {
                const r = mitglieder.find(m => m.record_id === id);
                if (r) crud.mitglieder.openDetail(r);
              }}
              empty={{
                text: tx('Noch keine Mitglieder — die Mitgliedsnummer wird beim Anbieten geprüft.'),
                action: crud.mitglieder.canWrite ? { label: tx('Mitglied anlegen'), onClick: () => crud.mitglieder.openCreate({}) } : undefined,
              }}
            />
          </>
        }
        primary={
          <CalendarWidget
            events={events}
            defaultView="agenda"
            views={['agenda', 'month', 'week']}
            locale={dateFnsLocale()}
            onEventClick={ev => onSpielClick(ev.id)}
          />
        }
      />
      {crud.surfaces}
    </div>
  );
}
