import type { Spiele, Fahrtangebote } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface SpieleDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Spiele;
  /** 1:N „Fahrtangebote" (spiel): VOLLE Liste — der Block filtert auf diesen Record. */
  fahrtangeboteList: Fahrtangebote[];
  /** Zeilen-Klick → overlay.push auf das Fahrtangebote-Detail (nie der Edit-Dialog). */
  onOpenFahrtangebote: (record: Fahrtangebote) => void;
  /** Kontextuelles „+": öffnet den Fahrtangebote-Dialog mit diesem Record vorgesetzt. */
  onAddFahrtangebote?: () => void;
}

export function SpieleDetails({
  record,
  fahrtangeboteList,
  onOpenFahrtangebote,
  onAddFahrtangebote,
}: SpieleDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('spiele', 'spieltermin')} value={record.fields.spieltermin} format="datetime" />
        <RecordField label={fieldLabel('spiele', 'mannschaft')} value={record.fields.mannschaft} format="text" />
        <RecordField label={fieldLabel('spiele', 'gegner')} value={record.fields.gegner} format="text" />
        <RecordField label={fieldLabel('spiele', 'austragungsort')} value={record.fields.austragungsort} format="text" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('fahrtangebote')}
        items={fahrtangeboteList.filter(r => extractRecordId(r.fields.spiel) === record.record_id)}
        map={r => ({ name: displayNameOf('fahrtangebote', r.fields as Record<string, unknown>) || appLabel('fahrtangebote'), meta: undefined })}
        onOpen={onOpenFahrtangebote}
        onAdd={onAddFahrtangebote}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.SPIELE} recordId={record.record_id} readOnly={!perms.canWrite('spiele')} />
    </>
  );
}
