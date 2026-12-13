import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Button, Card, Chip, Field, H1, Progress, Row, Screen, SectionTitle, T, TimePicker } from '@/components/ui';
import { dateKey, lastNDays, parseKey, WEEKDAY_SHORT } from '@/lib/health';
import { cancel, fmtTime, notificationsSupported, scheduleWeekly } from '@/lib/notify';
import { newId, useStore, type Supplement } from '@/lib/store';
import { C, R, S } from '@/lib/theme';

const COLORS = [C.rose, C.lavender, C.mint, C.peach, C.sky];

const PRESETS: { name: string; dose: string; hour: number }[] = [
  { name: 'Vitamin D3', dose: '1000 IU', hour: 13 },
  { name: 'Iron', dose: '18 mg', hour: 9 },
  { name: 'Omega-3', dose: '1000 mg', hour: 13 },
  { name: 'Magnesium', dose: '200 mg', hour: 21 },
  { name: 'Folic acid', dose: '400 mcg', hour: 9 },
  { name: 'Calcium', dose: '500 mg', hour: 19 },
  { name: 'Collagen', dose: '10 g', hour: 8 },
  { name: 'Biotin', dose: '30 mcg', hour: 9 },
  { name: 'Multivitamin', dose: '1 tablet', hour: 9 },
  { name: 'Probiotic', dose: '1 capsule', hour: 8 },
  { name: 'Creatine', dose: '5 g', hour: 17 },
  { name: 'Vitamin B12', dose: '250 mcg', hour: 9 },
];

/** Friendly, general timing tips based on the combination someone takes. */
function tips(list: Supplement[]) {
  const has = (s: string) => list.some((x) => x.name.toLowerCase().includes(s));
  const out: string[] = [];
  if (has('iron') && has('calcium')) out.push('Iron and calcium compete for absorption. Take them at least 2 hours apart.');
  if (has('iron')) out.push('Iron absorbs best with vitamin C, like a glass of orange juice, and away from coffee or tea.');
  if (has('vitamin d') || has('omega')) out.push('Vitamin D and omega-3 absorb better with a meal that has some fat.');
  if (has('magnesium')) out.push('Many people find magnesium in the evening helps them relax before sleep.');
  if (has('creatine')) out.push('Creatine works with daily use, so timing matters less than not skipping days.');
  return out;
}

export default function Supplements() {
  const list = useStore((s) => s.supplements);
  const log = useStore((s) => s.supplementLog);
  const toggleTaken = useStore((s) => s.toggleSupplementTaken);
  const removeSupplement = useStore((s) => s.removeSupplement);
  const [editing, setEditing] = useState<Supplement | null>(null);

  const today = dateKey();
  const taken = log[today] ?? [];
  const sorted = useMemo(() => [...list].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute)), [list]);
  const doneCount = list.filter((s) => taken.includes(s.id)).length;
  const week = lastNDays(7);
  const advice = tips(list);

  function startNew() {
    setEditing({ id: newId(), name: '', dose: '', hour: 9, minute: 0, color: COLORS[list.length % COLORS.length], remind: true });
  }

  async function remove(s: Supplement) {
    await cancel([s.notificationId]);
    removeSupplement(s.id);
  }

  return (
    <Screen>
      <H1>Supplements</H1>

      {list.length ? (
        <Card tint={C.mintSoft}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: C.mintDark, fontWeight: '700', fontSize: 16 }}>
              {doneCount === list.length ? 'All done for today' : `${doneCount} of ${list.length} taken today`}
            </Text>
            {doneCount === list.length ? <Ionicons name="sparkles" size={20} color={C.mintDark} /> : null}
          </Row>
          <Progress value={list.length ? doneCount / list.length : 0} color={C.mint} track={C.card} height={10} />
          <Row style={{ justifyContent: 'space-between' }}>
            {week.map((d) => {
              const n = list.filter((s) => (log[d] ?? []).includes(s.id)).length;
              const pct = list.length ? n / list.length : 0;
              return (
                <View key={d} style={{ alignItems: 'center', gap: 4 }}>
                  <View style={[styles.dayDot, { backgroundColor: pct === 1 ? C.mint : pct > 0 ? '#9FDCC9' : C.card }]} />
                  <Text style={{ fontSize: 11, color: C.mintDark }}>{WEEKDAY_SHORT[parseKey(d).getDay()]}</Text>
                </View>
              );
            })}
          </Row>
        </Card>
      ) : (
        <Card tint={C.roseSoft}>
          <Text style={{ color: C.roseDark, fontWeight: '700', fontSize: 16 }}>Never miss a dose</Text>
          <Text style={{ color: C.roseDark, fontSize: 14 }}>
            Add your vitamins and supplements, check them off each day, and get a reminder at the right time.
          </Text>
        </Card>
      )}

      {sorted.map((s) => {
        const isTaken = taken.includes(s.id);
        return (
          <Pressable key={s.id} onPress={() => setEditing(s)} style={[styles.row, isTaken && { opacity: 0.75 }]}>
            <View style={[styles.pill, { backgroundColor: s.color }]}>
              <Ionicons name="medical" size={16} color={C.white} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, isTaken && { textDecorationLine: 'line-through', color: C.textSoft }]}>{s.name}</Text>
              <Text style={{ fontSize: 13, color: C.textSoft }}>
                {s.dose ? `${s.dose} · ` : ''}
                {fmtTime(s.hour, s.minute)}
                {s.remind ? '  ' : ''}
                {s.remind ? <Ionicons name="notifications" size={12} color={C.textMuted} /> : null}
              </Text>
            </View>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isTaken }}
              accessibilityLabel={`Mark ${s.name} as taken`}
              onPress={() => toggleTaken(s.id)}
              hitSlop={8}
              style={[styles.check, isTaken && { backgroundColor: C.mint, borderColor: C.mint }]}>
              {isTaken ? <Ionicons name="checkmark" size={20} color={C.white} /> : null}
            </Pressable>
          </Pressable>
        );
      })}

      {editing ? (
        <SupplementForm
          key={editing.id}
          initial={editing}
          isNew={!list.some((x) => x.id === editing.id)}
          onClose={() => setEditing(null)}
          onDelete={async () => {
            await remove(editing);
            setEditing(null);
          }}
        />
      ) : (
        <Button label="Add a supplement" icon="add" onPress={startNew} />
      )}

      {advice.length ? (
        <>
          <SectionTitle>Smart timing tips</SectionTitle>
          <Card tint={C.lavenderSoft}>
            {advice.map((a) => (
              <Row key={a} style={{ alignItems: 'flex-start' }}>
                <Ionicons name="bulb" size={16} color={C.lavenderDark} style={{ marginTop: 2 }} />
                <Text style={{ color: C.lavenderDark, fontSize: 13, flex: 1, lineHeight: 19 }}>{a}</Text>
              </Row>
            ))}
            <Text style={{ color: C.lavender, fontSize: 11 }}>General information, not medical advice. Ask your doctor about doses.</Text>
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

function SupplementForm({
  initial,
  isNew,
  onClose,
  onDelete,
}: {
  initial: Supplement;
  isNew: boolean;
  onClose: () => void;
  onDelete: () => void;
}) {
  const upsert = useStore((s) => s.upsertSupplement);
  const [s, setS] = useState(initial);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!s.name.trim()) {
      setError('Enter the supplement name.');
      return;
    }
    setSaving(true);
    try {
      await cancel([initial.notificationId]);
      let notificationId: string | undefined;
      if (s.remind) {
        const ids = await scheduleWeekly(`Time for your ${s.name.trim()} 💊`, s.dose ? `Take ${s.dose} now.` : 'Tap to check it off in TrueBite.', [1, 2, 3, 4, 5, 6, 7], s.hour, s.minute);
        notificationId = ids[0];
      }
      upsert({ ...s, name: s.name.trim(), dose: s.dose.trim(), notificationId });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card style={{ borderColor: C.rose, borderWidth: 1.5 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 17, fontWeight: '700', color: C.text }}>{isNew ? 'New supplement' : 'Edit supplement'}</Text>
        <Pressable onPress={onClose} accessibilityLabel="Close" hitSlop={8}>
          <Ionicons name="close" size={22} color={C.textSoft} />
        </Pressable>
      </Row>
      {isNew ? (
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {PRESETS.map((p) => (
            <Chip
              key={p.name}
              label={p.name}
              active={s.name === p.name}
              onPress={() => {
                setS({ ...s, name: p.name, dose: p.dose, hour: p.hour, minute: 0 });
                setError('');
              }}
            />
          ))}
        </Row>
      ) : null}
      <Row gap={S.md}>
        <Field label="Name" value={s.name} onChangeText={(t) => { setS({ ...s, name: t }); setError(''); }} placeholder="Vitamin D3" />
        <Field label="Dose" value={s.dose} onChangeText={(t) => setS({ ...s, dose: t })} placeholder="1000 IU" />
      </Row>
      <Row style={{ justifyContent: 'space-between' }}>
        <T soft small>
          Time
        </T>
        <TimePicker hour={s.hour} minute={s.minute} onChange={(h, m) => setS({ ...s, hour: h, minute: m })} />
      </Row>
      <Row style={{ justifyContent: 'space-between' }}>
        <T soft small style={{ flex: 1 }}>
          Remind me every day{notificationsSupported ? '' : ' (on your phone)'}
        </T>
        <Switch value={s.remind} onValueChange={(v) => setS({ ...s, remind: v })} trackColor={{ true: C.rose, false: C.border }} thumbColor={C.white} />
      </Row>
      <Row gap={6}>
        {COLORS.map((c) => (
          <Pressable
            key={c}
            accessibilityLabel="Pick color"
            onPress={() => setS({ ...s, color: c })}
            style={[styles.swatch, { backgroundColor: c }, s.color === c && { borderColor: C.text }]}
          />
        ))}
      </Row>
      {error ? <Text style={{ color: C.danger, fontSize: 13 }}>{error}</Text> : null}
      <Row>
        {!isNew ? <Button label="Delete" variant="danger" icon="trash-outline" onPress={onDelete} /> : null}
        <Button label={saving ? 'Saving…' : 'Save'} icon="checkmark" onPress={save} disabled={saving} style={{ flex: 1 }} />
      </Row>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.card, borderRadius: R.lg, padding: S.lg, borderWidth: 1, borderColor: C.border },
  pill: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '600', color: C.text },
  check: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  dayDot: { width: 22, height: 22, borderRadius: 11 },
  swatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: 'transparent' },
});
