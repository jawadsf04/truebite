import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { MEALS, mealForNow } from '@/components/meal-types';
import { ProductSheet, type SheetStart } from '@/components/product-sheet';
import { Button, Card, Chip, H1, Row, Screen, SectionTitle, Stepper, T } from '@/components/ui';
import { searchFoods, type Food } from '@/lib/foods';
import { dateKey } from '@/lib/health';
import {
  accuracy,
  hiddenItems,
  itemFromFood,
  itemNutrients,
  parseMeal,
  totals,
  type HiddenQuestion,
  type MealItem,
} from '@/lib/parser';
import { useStore, type MealType, type MyFood } from '@/lib/store';
import { C, R, S } from '@/lib/theme';
import { itemFromUsda, searchUsda, type UsdaFood } from '@/lib/usda';

const EXAMPLES = [
  '2 eggs fried, a slice of whole wheat toast with butter and a latte with oat milk',
  'grilled chicken breast, 1 cup rice and a salad',
  'greek yogurt with blueberries and honey',
  'chicken shawarma and a cola',
];

export default function LogMeal() {
  const params = useLocalSearchParams<{ meal?: MealType }>();
  const addMeal = useStore((s) => s.addMeal);
  const meals = useStore((s) => s.meals);

  const [mealType, setMealType] = useState<MealType>(params.meal ?? mealForNow());
  const [text, setText] = useState('');
  const [items, setItems] = useState<MealItem[] | null>(null);
  const [questions, setQuestions] = useState<HiddenQuestion[]>([]);
  const [unmatched, setUnmatched] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [sheet, setSheet] = useState<SheetStart | null>(null);
  const myFoods = useStore((s) => s.myFoods);
  const removeMyFood = useStore((s) => s.removeMyFood);

  // When opened from a meal's "+" button, switch to that meal.
  const [lastParam, setLastParam] = useState(params.meal);
  if (params.meal !== lastParam) {
    setLastParam(params.meal);
    if (params.meal) setMealType(params.meal);
  }

  const recent = useMemo(() => {
    const seen = new Set<string>();
    return [...meals]
      .reverse()
      .filter((m) => m.text && !seen.has(m.text) && seen.add(m.text))
      .slice(0, 3);
  }, [meals]);

  function analyze(input = text) {
    if (!input.trim()) {
      setError('Describe what you ate first, like "2 eggs and a banana".');
      return;
    }
    const r = parseMeal(input);
    setText(input);
    setItems(r.items);
    setQuestions(r.questions);
    setUnmatched(r.unmatched);
    setError(r.items.length ? '' : "We couldn't recognize any foods. Try simpler words or search below.");
    if (!r.items.length) setShowSearch(true);
  }

  function reset() {
    setText('');
    setItems(null);
    setQuestions([]);
    setUnmatched([]);
    setError('');
    setShowSearch(false);
  }

  const allItems = useMemo(() => (items ? [...items, ...hiddenItems(questions, items)] : []), [items, questions]);
  const sum = totals(allItems);
  const acc = accuracy(allItems);

  function save() {
    if (!allItems.length) {
      setError('Add at least one food before saving.');
      return;
    }
    addMeal({ date: dateKey(), type: mealType, items: allItems, text: text.trim() });
    reset();
    router.navigate('/');
  }

  function addItem(it: MealItem) {
    setItems((prev) => [...(prev ?? []), it]);
    setError('');
  }

  return (
    <Screen>
      <H1>Log a meal</H1>
      <Row gap={6} style={{ flexWrap: 'wrap' }}>
        {MEALS.map((m) => (
          <Chip key={m.type} label={m.label} icon={m.icon} active={mealType === m.type} onPress={() => setMealType(m.type)} color={m.color} />
        ))}
      </Row>

      <Card>
        <TextInput
          value={text}
          onChangeText={(t) => {
            setText(t);
            setError('');
          }}
          placeholder="Describe it like you'd tell a friend: 2 eggs fried, toast with butter and a latte"
          placeholderTextColor={C.textMuted}
          multiline
          style={styles.input}
        />
        <Row>
          <Button label={items ? 'Analyze again' : 'Analyze'} icon="sparkles" onPress={() => analyze()} style={{ flex: 1 }} />
          {items ? <Button label="Clear" variant="secondary" onPress={reset} /> : null}
        </Row>
        {error ? <Text style={{ color: C.danger, fontSize: 13 }}>{error}</Text> : null}
      </Card>

      <Row>
        <Button label="Scan barcode" icon="barcode-outline" variant="secondary" onPress={() => setSheet({ mode: 'scan' })} style={{ flex: 1 }} />
        <Button label="From a label" icon="document-text-outline" variant="secondary" onPress={() => setSheet({ mode: 'label' })} style={{ flex: 1 }} />
      </Row>

      {!items ? (
        <>
          {myFoods.length ? (
            <>
              <SectionTitle>My foods</SectionTitle>
              {myFoods.slice(0, 5).map((f) => (
                <MyFoodRow key={f.id} food={f} onPress={() => setSheet({ mode: 'amount', product: f })} onRemove={() => removeMyFood(f.id)} />
              ))}
            </>
          ) : null}
          {recent.length ? (
            <>
              <SectionTitle>Eat this again</SectionTitle>
              {recent.map((m) => (
                <Pressable key={m.id} style={styles.suggest} onPress={() => analyze(m.text)}>
                  <Ionicons name="time-outline" size={18} color={C.rose} />
                  <Text style={{ flex: 1, color: C.text, fontSize: 14 }} numberOfLines={2}>
                    {m.text}
                  </Text>
                </Pressable>
              ))}
            </>
          ) : null}
          <SectionTitle>Try an example</SectionTitle>
          {EXAMPLES.map((e) => (
            <Pressable key={e} style={styles.suggest} onPress={() => analyze(e)}>
              <Ionicons name="chatbubble-ellipses-outline" size={18} color={C.lavender} />
              <Text style={{ flex: 1, color: C.text, fontSize: 14 }}>{e}</Text>
            </Pressable>
          ))}
          <Button label="Search a food instead" variant="ghost" icon="search" onPress={() => { setItems([]); setShowSearch(true); }} />
        </>
      ) : (
        <>
          {questions.length ? <SectionTitle>Hidden calories check</SectionTitle> : null}
          {questions.map((q) => (
            <Card key={q.id} tint={C.peachSoft}>
              <Row>
                <Ionicons name={q.kind === 'sugar' ? 'cube-outline' : 'water-outline'} size={18} color={C.peachDark} />
                <Text style={{ color: C.peachDark, fontWeight: '700', fontSize: 15, flex: 1 }}>{q.title}</Text>
              </Row>
              <Text style={{ color: C.peachDark, fontSize: 12 }}>{q.hint}</Text>
              <Row gap={6} style={{ flexWrap: 'wrap' }}>
                {q.options.map((o, i) => (
                  <Chip
                    key={o.label}
                    label={o.label}
                    active={q.selected === i}
                    color={C.peachDark}
                    onPress={() => setQuestions((qs) => qs.map((x) => (x.id === q.id ? { ...x, selected: i } : x)))}
                  />
                ))}
              </Row>
            </Card>
          ))}

          {unmatched.map((u) => (
            <Card key={u} tint={C.roseSoft}>
              <Text style={{ color: C.roseDark, fontSize: 14 }}>
                We couldn&apos;t find &ldquo;{u}&rdquo;. Search for it below so nothing is missed.
              </Text>
            </Card>
          ))}

          {allItems.length ? (
            <Card>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <View>
                  <Text style={{ fontSize: 30, fontWeight: '700', color: C.text }}>
                    {Math.round(sum.kcal)} <Text style={{ fontSize: 15, fontWeight: '400', color: C.textSoft }}>kcal</Text>
                  </Text>
                  <Text style={{ color: C.mintDark, fontWeight: '700' }}>{Math.round(sum.protein)} g protein</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T soft small>
                    Accuracy
                  </T>
                  <Text style={{ fontWeight: '700', color: acc.level === 'high' ? C.mintDark : acc.level === 'good' ? C.skyDark : C.peachDark }}>
                    {acc.label} ±{acc.pct}%
                  </Text>
                </View>
              </Row>
              <MacroSplit p={sum.protein} c={sum.carbs} f={sum.fat} />
              {allItems.map((it) => {
                const isHidden = !items!.some((x) => x.key === it.key);
                return (
                  <ItemRow
                    key={it.key}
                    item={it}
                    readOnly={isHidden}
                    onGrams={(g) => setItems((prev) => prev!.map((x) => (x.key === it.key ? { ...x, grams: g, amountLabel: `${g} g`, confidence: 'high' } : x)))}
                    onRemove={() => {
                      setItems((prev) => prev!.filter((x) => x.key !== it.key));
                      setQuestions((qs) => qs.filter((q) => q.forItem !== it.key));
                    }}
                  />
                );
              })}
              <Text style={{ fontSize: 11, color: C.textSoft }}>
                <Ionicons name="checkmark-circle" size={11} color={C.mint} /> USDA FoodData Central.{' '}
                <Ionicons name="ellipse" size={9} color={C.peach} /> Recipe estimate.{' '}
                <Ionicons name="barcode-outline" size={11} color={C.skyDark} /> Package label. Change grams to match your portion.
              </Text>
            </Card>
          ) : null}

          {showSearch ? (
            <FoodSearch onAdd={addItem} initial={unmatched[0] ?? ''} onPickMine={(f) => setSheet({ mode: 'amount', product: f })} />
          ) : (
            <Button label="Add another food" variant="secondary" icon="add" onPress={() => setShowSearch(true)} />
          )}

          <Button label={`Save to ${MEALS.find((m) => m.type === mealType)!.label.toLowerCase()}`} icon="checkmark" onPress={save} />
        </>
      )}
      <ProductSheet start={sheet} onClose={() => setSheet(null)} onAdd={addItem} />
    </Screen>
  );
}

function MacroSplit({ p, c, f }: { p: number; c: number; f: number }) {
  const kp = p * 4;
  const kc = c * 4;
  const kf = f * 9;
  const t = kp + kc + kf || 1;
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2 }}>
        <View style={{ flex: kp / t, backgroundColor: C.mint }} />
        <View style={{ flex: kc / t, backgroundColor: C.peach }} />
        <View style={{ flex: kf / t, backgroundColor: C.lavender }} />
      </View>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 12, color: C.mintDark }}>Protein {Math.round(p)} g</Text>
        <Text style={{ fontSize: 12, color: C.peachDark }}>Carbs {Math.round(c)} g</Text>
        <Text style={{ fontSize: 12, color: C.lavenderDark }}>Fat {Math.round(f)} g</Text>
      </Row>
    </View>
  );
}

function ItemRow({ item, onGrams, onRemove, readOnly }: { item: MealItem; onGrams: (g: number) => void; onRemove: () => void; readOnly?: boolean }) {
  const n = itemNutrients(item);
  return (
    <View style={styles.itemRow}>
      <View style={{ flex: 1, gap: 2 }}>
        <Row gap={6}>
          <Ionicons
            name={item.source === 'usda' ? 'checkmark-circle' : item.source === 'custom' ? 'barcode-outline' : 'ellipse'}
            size={item.source === 'estimate' ? 10 : 14}
            color={item.source === 'usda' ? C.mint : item.source === 'custom' ? C.skyDark : C.peach}
          />
          <Text style={{ fontSize: 14, fontWeight: '600', color: C.text, flexShrink: 1 }}>{item.name}</Text>
        </Row>
        <Text style={{ fontSize: 12, color: C.textSoft }}>
          {item.note ? `${item.note} · ` : ''}
          {/\d\s*(g|ml)$/.test(item.amountLabel) ? item.amountLabel : `${item.amountLabel} · ${item.grams} g`}
        </Text>
        <Text style={{ fontSize: 12, color: C.textSoft }}>
          {Math.round(n.kcal)} kcal · {Math.round(n.protein * 10) / 10} g protein
        </Text>
      </View>
      {readOnly ? null : (
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <Stepper value={item.grams} onChange={onGrams} step={10} min={5} max={2000} format={(v) => `${v} g`} />
          <Pressable onPress={onRemove} hitSlop={8} accessibilityLabel={`Remove ${item.name}`}>
            <Text style={{ color: C.textMuted, fontSize: 12 }}>Remove</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function MyFoodRow({ food, onPress, onRemove }: { food: MyFood; onPress: () => void; onRemove?: () => void }) {
  return (
    <Pressable style={styles.suggest} onPress={onPress}>
      <Ionicons name={food.barcode ? 'barcode-outline' : 'document-text-outline'} size={18} color={C.skyDark} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.text, fontSize: 14 }} numberOfLines={1}>
          {food.name}
          {food.brand ? <Text style={{ color: C.textSoft }}> · {food.brand}</Text> : null}
        </Text>
        <Text style={{ color: C.textSoft, fontSize: 12 }}>
          100 g · {Math.round(food.per100.kcal)} kcal · {Math.round(food.per100.p * 10) / 10} g protein
        </Text>
      </View>
      {onRemove ? (
        <Pressable onPress={onRemove} hitSlop={8} accessibilityLabel={`Remove ${food.name} from My foods`}>
          <Ionicons name="close" size={18} color={C.textMuted} />
        </Pressable>
      ) : (
        <Ionicons name="add-circle" size={22} color={C.skyDark} />
      )}
    </Pressable>
  );
}

function FoodSearch({ onAdd, initial, onPickMine }: { onAdd: (it: MealItem) => void; initial: string; onPickMine: (f: MyFood) => void }) {
  const [q, setQ] = useState(initial);
  const [online, setOnline] = useState<UsdaFood[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const local = searchFoods(q);
  const myFoods = useStore((s) => s.myFoods);
  const query = q.trim().toLowerCase();
  const mine = query ? myFoods.filter((f) => `${f.name} ${f.brand ?? ''}`.toLowerCase().includes(query)).slice(0, 5) : [];

  async function goOnline() {
    if (!q.trim()) {
      setErr('Type a food name first.');
      return;
    }
    setLoading(true);
    setErr('');
    try {
      const r = await searchUsda(q);
      setOnline(r);
      if (!r.length) setErr('No matches. Try a simpler name, like "salmon" or "rice".');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Search failed. Check your connection.');
    } finally {
      setLoading(false);
    }
  }

  const addLocal = (fd: Food) => onAdd(itemFromFood(fd, fd.units[fd.def], `1 ${fd.def}`, 'good'));

  return (
    <Card>
      <Row style={[styles.searchBox]}>
        <Ionicons name="search" size={18} color={C.textSoft} />
        <TextInput
          value={q}
          onChangeText={(t) => {
            setQ(t);
            setOnline(null);
            setErr('');
          }}
          placeholder="Search foods, like salmon"
          placeholderTextColor={C.textMuted}
          style={{ flex: 1, paddingVertical: 10, fontSize: 15, color: C.text }}
          onSubmitEditing={goOnline}
        />
      </Row>
      {mine.map((f) => (
        <MyFoodRow key={f.id} food={f} onPress={() => onPickMine(f)} />
      ))}
      {local.map((fd) => (
        <Pressable key={fd.id} style={styles.result} onPress={() => addLocal(fd)}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, color: C.text }}>{fd.name}</Text>
            <Text style={{ fontSize: 12, color: C.textSoft }}>
              1 {fd.def} ({fd.units[fd.def]} g) · {Math.round((fd.kcal * fd.units[fd.def]) / 100)} kcal ·{' '}
              {Math.round((fd.p * fd.units[fd.def]) / 10) / 10} g protein
            </Text>
          </View>
          <Ionicons name="add-circle" size={22} color={C.rose} />
        </Pressable>
      ))}
      {online?.map((fd) => (
        <Pressable key={fd.fdcId} style={styles.result} onPress={() => onAdd(itemFromUsda(fd))}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, color: C.text }}>{fd.name}</Text>
            <Text style={{ fontSize: 12, color: C.textSoft }}>
              100 g · {Math.round(fd.kcal)} kcal · {Math.round(fd.p * 10) / 10} g protein · USDA
            </Text>
          </View>
          <Ionicons name="add-circle" size={22} color={C.mint} />
        </Pressable>
      ))}
      {loading ? <ActivityIndicator color={C.rose} /> : null}
      {err ? <Text style={{ color: C.danger, fontSize: 13 }}>{err}</Text> : null}
      <Button label="Search the full USDA database" variant="ghost" icon="globe-outline" onPress={goOnline} />
    </Card>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 90, fontSize: 16, color: C.text, textAlignVertical: 'top', lineHeight: 22 },
  suggest: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderRadius: R.md, padding: S.md, borderWidth: 1, borderColor: C.border },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingTop: S.md, borderTopWidth: 1, borderTopColor: C.border },
  searchBox: { backgroundColor: C.bg, borderRadius: R.md, paddingHorizontal: 12 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.border },
});
