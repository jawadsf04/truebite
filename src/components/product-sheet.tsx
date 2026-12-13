// Full-screen sheet for packaged food: scan a barcode (or type it), see the label values,
// type how many grams you had, and add it to the meal. Unknown products are typed in once
// from the label and remembered by barcode.
import Ionicons from '@expo/vector-icons/Ionicons';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Card, Chip, Field, H1, Row, Screen, T } from '@/components/ui';
import { cleanBarcode, itemFromProduct, lookupOpenFoodFacts, proteinQuality, type Product } from '@/lib/barcode';
import type { MealItem } from '@/lib/parser';
import { useStore } from '@/lib/store';
import { C, R, S } from '@/lib/theme';

export type SheetStart = { mode: 'scan' } | { mode: 'amount'; product: Product } | { mode: 'label' };

type View_ =
  | { kind: 'scan' }
  | { kind: 'loading'; barcode: string }
  | { kind: 'amount'; product: Product }
  | { kind: 'label'; barcode?: string; draft?: Product; notFound?: boolean };

const fromStart = (s: SheetStart): View_ =>
  s.mode === 'scan' ? { kind: 'scan' } : s.mode === 'amount' ? { kind: 'amount', product: s.product } : { kind: 'label' };

export function ProductSheet({ start, onClose, onAdd }: { start: SheetStart | null; onClose: () => void; onAdd: (it: MealItem) => void }) {
  return (
    <Modal visible={!!start} animationType="slide" onRequestClose={onClose} presentationStyle="fullScreen">
      {start ? <SheetBody start={start} onClose={onClose} onAdd={onAdd} /> : null}
    </Modal>
  );
}

function SheetBody({ start, onClose, onAdd }: { start: SheetStart; onClose: () => void; onAdd: (it: MealItem) => void }) {
  const [view, setView] = useState<View_>(() => fromStart(start));
  const [error, setError] = useState('');
  const myFoods = useStore((s) => s.myFoods);
  const saveMyFood = useStore((s) => s.saveMyFood);

  async function lookup(raw: string) {
    const barcode = cleanBarcode(raw);
    if (!barcode) {
      setError('A barcode has 8 to 14 digits. Check the number and try again.');
      return;
    }
    setError('');
    // Products you saved or corrected yourself come first.
    const mine = myFoods.find((f) => f.barcode === barcode);
    if (mine) {
      setView({ kind: 'amount', product: mine });
      return;
    }
    setView({ kind: 'loading', barcode });
    try {
      const found = await lookupOpenFoodFacts(barcode);
      setView(found ? { kind: 'amount', product: found } : { kind: 'label', barcode, notFound: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lookup failed.');
      setView({ kind: 'scan' });
    }
  }

  function add(product: Product, grams: number) {
    const saved = saveMyFood(product);
    onAdd(itemFromProduct(saved, grams));
    onClose();
  }

  const title =
    view.kind === 'scan' || view.kind === 'loading'
      ? 'Scan a barcode'
      : view.kind === 'amount'
        ? 'How much did you have?'
        : view.notFound
          ? 'New product'
          : view.draft
            ? 'Edit label values'
            : 'Add from a label';

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1 style={{ flex: 1 }}>{title}</H1>
        <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
          <Ionicons name="close" size={28} color={C.textSoft} />
        </Pressable>
      </Row>

      {view.kind === 'scan' ? <Scanner onCode={lookup} error={error} /> : null}

      {view.kind === 'loading' ? (
        <Card>
          <Row>
            <ActivityIndicator color={C.rose} />
            <T soft>Looking up {view.barcode}…</T>
          </Row>
        </Card>
      ) : null}

      {view.kind === 'amount' ? (
        <AmountPicker
          product={view.product}
          onAdd={(g) => add(view.product, g)}
          onEdit={() => setView({ kind: 'label', barcode: view.product.barcode, draft: view.product })}
          onScanAgain={start.mode === 'scan' ? () => setView({ kind: 'scan' }) : undefined}
        />
      ) : null}

      {view.kind === 'label' ? (
        <LabelForm
          barcode={view.barcode}
          draft={view.draft}
          notFound={view.notFound}
          onDone={(p) => setView({ kind: 'amount', product: saveMyFood(p) })}
        />
      ) : null}
    </Screen>
  );
}

// ----- Scanner -----

const BARCODE_TYPES = ['ean13', 'ean8', 'upc_a', 'upc_e'] as const;

function Scanner({ onCode, error }: { onCode: (code: string) => void; error: string }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [typed, setTyped] = useState('');
  const handled = useRef(false);

  function onScanned(r: BarcodeScanningResult) {
    // The camera reports the same code many times a second; take the first one.
    if (handled.current) return;
    handled.current = true;
    onCode(r.data);
  }

  return (
    <>
      <View style={styles.cameraBox}>
        {permission?.granted ? (
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: [...BARCODE_TYPES] }}
              onBarcodeScanned={onScanned}
            />
            <View pointerEvents="none" style={styles.frame} />
          </>
        ) : (
          <View style={styles.cameraEmpty}>
            <Ionicons name="barcode-outline" size={48} color={C.rose} />
            {permission && !permission.canAskAgain ? (
              <T soft style={{ textAlign: 'center' }}>
                Camera access is off for TrueBite. Turn it on in your phone&apos;s Settings, or type the barcode number below.
              </T>
            ) : (
              <>
                <T soft style={{ textAlign: 'center' }}>
                  Point the camera at the barcode on the package. The photo stays on your phone.
                </T>
                <Button label="Turn on camera" icon="camera" onPress={requestPermission} />
              </>
            )}
          </View>
        )}
      </View>
      {permission?.granted ? (
        <T soft small style={{ textAlign: 'center' }}>
          Hold the barcode inside the frame. It scans by itself.
        </T>
      ) : null}

      <Card>
        <Text style={{ fontSize: 14, fontWeight: '600', color: C.text }}>Or type the number under the barcode</Text>
        <Row>
          <TextInput
            value={typed}
            onChangeText={(t) => setTyped(t.replace(/[^\d]/g, ''))}
            placeholder="5449000000996"
            placeholderTextColor={C.textMuted}
            keyboardType="number-pad"
            maxLength={14}
            style={styles.input}
            onSubmitEditing={() => onCode(typed)}
          />
          <Button label="Look up" onPress={() => onCode(typed)} />
        </Row>
        {error ? <Text style={{ color: C.danger, fontSize: 13 }}>{error}</Text> : null}
      </Card>
      {Platform.OS === 'web' ? (
        <T soft small>
          In the web preview the camera may not be available. On your phone it opens the back camera.
        </T>
      ) : null}
    </>
  );
}

// ----- Amount -----

function AmountPicker({
  product,
  onAdd,
  onEdit,
  onScanAgain,
}: {
  product: Product;
  onAdd: (grams: number) => void;
  onEdit: () => void;
  onScanAgain?: () => void;
}) {
  const presets = [
    product.servingG ? { label: `1 serving · ${product.servingG} g`, g: product.servingG } : null,
    { label: '100 g', g: 100 },
    product.packG && product.packG !== product.servingG ? { label: `Whole pack · ${product.packG} g`, g: product.packG } : null,
  ].filter((x): x is { label: string; g: number } => !!x);
  const [text, setText] = useState(String(presets[0].g));
  const grams = parseFloat(text.replace(',', '.'));
  const valid = Number.isFinite(grams) && grams > 0 && grams <= 5000;
  const k = valid ? grams / 100 : 0;
  const pq = proteinQuality(product.per100);

  return (
    <>
      <Card>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: C.text }}>{product.name}</Text>
            {product.brand ? <T soft small>{product.brand}</T> : null}
          </View>
          <View style={[styles.badge, { backgroundColor: product.from === 'label' ? C.lavenderSoft : C.skySoft }]}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: product.from === 'label' ? C.lavenderDark : C.skyDark }}>
              {product.from === 'label' ? 'Your label values' : 'Open Food Facts'}
            </Text>
          </View>
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Per100 label="kcal" value={product.per100.kcal} />
          <Per100 label="protein" value={product.per100.p} unit="g" />
          <Per100 label="carbs" value={product.per100.c} unit="g" />
          <Per100 label="fat" value={product.per100.f} unit="g" />
        </Row>
        <T soft small>
          Per 100 g{product.barcode ? ` · barcode ${product.barcode}` : ''}
        </T>
        {pq ? (
          <Row style={[styles.pq, { backgroundColor: pq.tone === 'great' || pq.tone === 'good' ? C.mintSoft : pq.tone === 'ok' ? C.peachSoft : C.roseSoft }]}>
            <Ionicons
              name={pq.tone === 'great' ? 'star' : pq.tone === 'good' ? 'barbell-outline' : 'information-circle-outline'}
              size={16}
              color={pq.tone === 'great' || pq.tone === 'good' ? C.mintDark : pq.tone === 'ok' ? C.peachDark : C.roseDark}
            />
            <Text style={{ flex: 1, fontSize: 13, color: pq.tone === 'great' || pq.tone === 'good' ? C.mintDark : pq.tone === 'ok' ? C.peachDark : C.roseDark }}>
              <Text style={{ fontWeight: '700' }}>{pq.label}:</Text> {pq.value} g protein per 100 kcal.{' '}
              {pq.tone === 'great' ? 'Great for your protein goal.' : pq.tone === 'good' ? 'A solid choice.' : pq.tone === 'ok' ? 'Pair it with a protein food.' : 'Mostly carbs or fat.'}
            </Text>
          </Row>
        ) : null}
      </Card>

      <Card>
        <Text style={{ fontSize: 15, fontWeight: '600', color: C.text }}>Amount in grams</Text>
        <Row>
          <TextInput value={text} onChangeText={setText} keyboardType="decimal-pad" style={[styles.input, { fontSize: 22, fontWeight: '700' }]} selectTextOnFocus />
          <Text style={{ fontSize: 16, color: C.textSoft }}>g</Text>
        </Row>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {presets.map((p) => (
            <Chip key={p.label} label={p.label} active={String(p.g) === text} onPress={() => setText(String(p.g))} />
          ))}
        </Row>
        <Row style={{ justifyContent: 'space-between', paddingTop: S.sm }}>
          <Text style={{ fontSize: 26, fontWeight: '700', color: C.text }}>
            {Math.round(product.per100.kcal * k)} <Text style={{ fontSize: 14, fontWeight: '400', color: C.textSoft }}>kcal</Text>
          </Text>
          <Text style={{ fontSize: 16, fontWeight: '700', color: C.mintDark }}>{Math.round(product.per100.p * k * 10) / 10} g protein</Text>
        </Row>
        {!valid ? <Text style={{ color: C.danger, fontSize: 13 }}>Type an amount between 1 and 5000 g.</Text> : null}
        <Button label="Add to meal" icon="add" onPress={() => valid && onAdd(grams)} disabled={!valid} />
      </Card>

      <Row style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
        <Button label="Values look wrong? Edit" variant="ghost" icon="create-outline" onPress={onEdit} />
        {onScanAgain ? <Button label="Scan another" variant="ghost" icon="barcode-outline" onPress={onScanAgain} /> : null}
      </Row>
    </>
  );
}

function Per100({ label, value, unit = '' }: { label: string; value: number; unit?: string }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={{ fontSize: 17, fontWeight: '700', color: C.text }}>
        {Math.round(value * 10) / 10}
        {unit}
      </Text>
      <Text style={{ fontSize: 12, color: C.textSoft }}>{label}</Text>
    </View>
  );
}

// ----- Label form -----

function LabelForm({ barcode, draft, notFound, onDone }: { barcode?: string; draft?: Product; notFound?: boolean; onDone: (p: Product) => void }) {
  const [name, setName] = useState(draft?.name ?? '');
  const [brand, setBrand] = useState(draft?.brand ?? '');
  const [basis, setBasis] = useState<'100' | 'serving'>('100');
  const [servingG, setServingG] = useState(draft?.servingG ? String(draft.servingG) : '');
  const [kcal, setKcal] = useState(draft ? String(draft.per100.kcal) : '');
  const [p, setP] = useState(draft ? String(draft.per100.p) : '');
  const [c, setC] = useState(draft ? String(draft.per100.c) : '');
  const [f, setF] = useState(draft ? String(draft.per100.f) : '');
  const [error, setError] = useState('');

  const n = (s: string) => {
    const v = parseFloat(s.replace(',', '.'));
    return Number.isFinite(v) && v >= 0 ? v : NaN;
  };

  function save() {
    const vals = { kcal: n(kcal), p: n(p || '0'), c: n(c || '0'), f: n(f || '0') };
    const serving = n(servingG);
    if (!name.trim()) return setError('Give the product a name.');
    if (Number.isNaN(vals.kcal)) return setError('Type the calories (kcal) from the label.');
    if ([vals.p, vals.c, vals.f].some(Number.isNaN)) return setError('Protein, carbs and fat must be numbers.');
    if (basis === 'serving' && !(serving > 0)) return setError('Type how many grams one serving is.');
    const toPer100 = basis === 'serving' ? 100 / serving : 1;
    const r = (v: number) => Math.round(v * toPer100 * 10) / 10;
    const per100 = { kcal: r(vals.kcal), p: r(vals.p), c: r(vals.c), f: r(vals.f) };
    if (per100.kcal > 950 || per100.p + per100.c + per100.f > 105) {
      return setError("Those values are more than 100 g of food can hold. Check the label's numbers and the 'per' setting.");
    }
    onDone({
      id: draft?.id,
      name: name.trim(),
      brand: brand.trim() || undefined,
      barcode: barcode ?? draft?.barcode,
      per100,
      servingG: serving > 0 ? Math.round(serving) : draft?.servingG,
      packG: draft?.packG,
      from: 'label',
    });
  }

  return (
    <>
      {notFound ? (
        <Card tint={C.peachSoft}>
          <Text style={{ color: C.peachDark, fontSize: 14 }}>
            This barcode isn&apos;t in the food database yet. Type the values from the nutrition label once, and TrueBite will
            remember it next time you scan it.
          </Text>
        </Card>
      ) : (
        <T soft small>
          Copy the numbers from the nutrition label. TrueBite remembers this product in My foods.
        </T>
      )}
      <Card>
        <Field label="Product name" value={name} onChangeText={setName} placeholder="Protein bar, chocolate" />
        <Field label="Brand (optional)" value={brand} onChangeText={setBrand} placeholder="Brand" />
        <Text style={styles.label}>The label shows values per</Text>
        <Row gap={6}>
          <Chip label="100 g" active={basis === '100'} onPress={() => setBasis('100')} />
          <Chip label="1 serving" active={basis === 'serving'} onPress={() => setBasis('serving')} />
        </Row>
        <Field
          label={basis === 'serving' ? 'One serving is' : 'One serving is (optional)'}
          suffix="g"
          value={servingG}
          onChangeText={setServingG}
          keyboardType="decimal-pad"
          placeholder="30"
        />
        <Row style={{ alignItems: 'flex-start' }}>
          <Field label="Calories" suffix="kcal" value={kcal} onChangeText={setKcal} keyboardType="decimal-pad" placeholder="0" />
          <Field label="Protein" suffix="g" value={p} onChangeText={setP} keyboardType="decimal-pad" placeholder="0" />
        </Row>
        <Row style={{ alignItems: 'flex-start' }}>
          <Field label="Carbs" suffix="g" value={c} onChangeText={setC} keyboardType="decimal-pad" placeholder="0" />
          <Field label="Fat" suffix="g" value={f} onChangeText={setF} keyboardType="decimal-pad" placeholder="0" />
        </Row>
        <T soft small>
          If the label shows only kJ, divide by 4.184 to get kcal.
        </T>
        {error ? <Text style={{ color: C.danger, fontSize: 13 }}>{error}</Text> : null}
        <Button label="Save product" icon="checkmark" onPress={save} />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  cameraBox: { height: 300, borderRadius: R.lg, overflow: 'hidden', backgroundColor: C.card, borderWidth: 1, borderColor: C.border },
  cameraEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: S.md, padding: S.lg },
  frame: { position: 'absolute', left: '12%', right: '12%', top: '30%', bottom: '30%', borderWidth: 3, borderColor: C.white, borderRadius: R.md },
  input: { flex: 1, backgroundColor: C.bg, borderRadius: R.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: C.text },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  pq: { borderRadius: R.md, padding: 10, alignItems: 'flex-start' },
  label: { fontSize: 13, fontWeight: '600', color: C.textSoft },
});
