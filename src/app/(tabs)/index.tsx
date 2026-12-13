import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Ring } from '@/components/charts';
import { MEALS } from '@/components/meal-types';
import { Button, Card, Field, H1, IconBubble, Progress, Row, Screen, SectionTitle, T } from '@/components/ui';
import { proteinSuggestions } from '@/lib/coach';
import { cyclePhase, dateKey } from '@/lib/health';
import { totals } from '@/lib/parser';
import { useStore } from '@/lib/store';
import { C, R, S } from '@/lib/theme';
import { useDay } from '@/lib/useDay';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Today() {
  const profile = useStore((s) => s.profile)!;
  const allMeals = useStore((s) => s.meals);
  const weights = useStore((s) => s.weights);
  const water = useStore((s) => s.water[dateKey()] ?? 0);
  const addWater = useStore((s) => s.addWater);
  const addMeal = useStore((s) => s.addMeal);
  const removeMeal = useStore((s) => s.removeMeal);
  const logWeight = useStore((s) => s.logWeight);
  const { meals, eaten, goal } = useDay();
  const [weighIn, setWeighIn] = useState('');
  const [weighError, setWeighError] = useState('');

  if (!goal) return null;
  const today = dateKey();
  const kcalLeft = Math.round(goal.kcal - eaten.kcal);
  const proteinLeft = Math.round(goal.protein - eaten.protein);
  const phase = cyclePhase(profile, today);
  const weighedToday = weights.some((w) => w.date === today);
  // Coach appears once the day has started, so it isn't nagging at breakfast time.
  const suggestions = meals.length ? proteinSuggestions(proteinLeft, kcalLeft, allMeals) : [];

  function saveWeight() {
    const kg = Number(weighIn.replace(',', '.'));
    if (!kg || kg < 30 || kg > 300) {
      setWeighError('Enter your weight in kg.');
      return;
    }
    logWeight(kg);
    setWeighIn('');
    setWeighError('');
  }

  return (
    <Screen>
      <View>
        <T soft small>
          {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
        </T>
        <H1>
          {greeting()}, {profile.name.split(' ')[0]}
        </H1>
      </View>

      {phase ? (
        <Pressable onPress={() => router.push('/activity')} style={styles.phase}>
          <Ionicons name="flower" size={16} color={C.lavenderDark} />
          <Text style={{ color: C.lavenderDark, fontSize: 13, fontWeight: '600' }}>
            Day {phase.day} · {phase.name} phase
          </Text>
          <Text style={{ color: C.lavender, fontSize: 13, flex: 1 }} numberOfLines={1}>
            {phase.tip}
          </Text>
        </Pressable>
      ) : null}

      <Card>
        <Row style={{ justifyContent: 'space-around' }}>
          <Ring
            value={eaten.kcal}
            max={goal.kcal}
            size={150}
            stroke={14}
            center={kcalLeft >= 0 ? kcalLeft.toLocaleString() : `+${Math.abs(kcalLeft).toLocaleString()}`}
            sub={kcalLeft >= 0 ? 'kcal left' : 'kcal over'}
            color={kcalLeft >= 0 ? C.rose : C.peach}
          />
          <View style={{ gap: S.md, alignItems: 'center' }}>
            <Ring
              value={eaten.protein}
              max={goal.protein}
              size={96}
              stroke={10}
              center={`${Math.round(eaten.protein)}g`}
              sub={`of ${goal.protein}g`}
              color={C.mint}
              track={C.mintSoft}
            />
            <T soft small>
              Protein
            </T>
          </View>
        </Row>
        <View style={{ gap: S.sm }}>
          <MacroBar label="Eaten" value={eaten.kcal} max={goal.kcal} unit="kcal" color={C.rose} track={C.roseSoft} />
          <MacroBar label="Carbs" value={eaten.carbs} max={goal.carbs} unit="g" color={C.peach} track={C.peachSoft} />
          <MacroBar label="Fat" value={eaten.fat} max={goal.fat} unit="g" color={C.lavender} track={C.lavenderSoft} />
        </View>
      </Card>

      {!weighedToday ? (
        <Card tint={C.skySoft}>
          <Row>
            <IconBubble name="scale" color={C.skyDark} bg={C.card} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.skyDark, fontWeight: '600', fontSize: 15 }}>Daily weigh-in</Text>
              <Text style={{ color: C.sky, fontSize: 13 }}>Best in the morning, before breakfast</Text>
            </View>
          </Row>
          <Row>
            <Field
              value={weighIn}
              onChangeText={(t) => {
                setWeighIn(t);
                setWeighError('');
              }}
              keyboardType="decimal-pad"
              placeholder="Today's weight"
              suffix="kg"
            />
            <Button label="Save" onPress={saveWeight} color={C.sky} style={{ paddingVertical: 12 }} />
          </Row>
          {weighError ? <Text style={{ color: C.danger, fontSize: 13 }}>{weighError}</Text> : null}
        </Card>
      ) : null}

      {suggestions.length ? (
        <Card tint={C.lavenderSoft}>
          <Row>
            <Ionicons name="sparkles" size={18} color={C.lavenderDark} />
            <Text style={{ color: C.lavenderDark, fontWeight: '700', fontSize: 15 }}>Protein gap: {proteinLeft} g left</Text>
          </Row>
          <Text style={{ color: C.lavenderDark, fontSize: 13 }}>
            Fits in your {Math.max(kcalLeft, 0)} kcal left. Tap to add as a snack.
          </Text>
          {suggestions.map((s) => (
            <Pressable
              key={s.label}
              onPress={() => addMeal({ date: today, type: 'snack', items: s.items, text: s.label })}
              style={styles.suggestion}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: C.text }}>{s.label}</Text>
                <Text style={{ fontSize: 12, color: C.textSoft }}>
                  {s.kcal} kcal{s.familiar ? " · you've had this before" : ''}
                </Text>
              </View>
              <Text style={{ color: C.mintDark, fontWeight: '700' }}>+{s.protein} g</Text>
              <Ionicons name="add-circle" size={22} color={C.lavender} />
            </Pressable>
          ))}
        </Card>
      ) : null}

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row>
            <IconBubble name="water" color={C.skyDark} bg={C.skySoft} />
            <View>
              <Text style={{ fontWeight: '600', fontSize: 15, color: C.text }}>Water</Text>
              <Text style={{ fontSize: 13, color: C.textSoft }}>
                {water} of {profile.waterGoal} glasses
              </Text>
            </View>
          </Row>
          <Row>
            <Pressable accessibilityLabel="Remove a glass" onPress={() => addWater(-1)} style={styles.round}>
              <Ionicons name="remove" size={18} color={C.skyDark} />
            </Pressable>
            <Pressable accessibilityLabel="Add a glass" onPress={() => addWater(1)} style={[styles.round, { backgroundColor: C.sky }]}>
              <Ionicons name="add" size={18} color={C.white} />
            </Pressable>
          </Row>
        </Row>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {Array.from({ length: Math.max(profile.waterGoal, water) }, (_, i) => (
            <Ionicons key={i} name={i < water ? 'water' : 'water-outline'} size={22} color={i < water ? C.sky : C.border} />
          ))}
        </Row>
      </Card>

      <SectionTitle>Meals</SectionTitle>
      {MEALS.map((m) => {
        const list = meals.filter((x) => x.type === m.type);
        const t = totals(list.flatMap((x) => x.items));
        return (
          <Card key={m.type} style={{ gap: S.sm }}>
            <Row>
              <IconBubble name={m.icon} color={m.color} bg={m.bg} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '600', fontSize: 16, color: C.text }}>{m.label}</Text>
                <Text style={{ fontSize: 13, color: C.textSoft }}>
                  {list.length ? `${Math.round(t.kcal)} kcal · ${Math.round(t.protein)} g protein` : 'Nothing logged yet'}
                </Text>
              </View>
              <Pressable
                accessibilityLabel={`Add ${m.label}`}
                onPress={() => router.push({ pathname: '/log', params: { meal: m.type } })}
                style={[styles.round, { backgroundColor: m.bg }]}>
                <Ionicons name="add" size={20} color={m.color} />
              </Pressable>
            </Row>
            {list.map((meal) => (
              <View key={meal.id} style={styles.mealRow}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, color: C.text }} numberOfLines={2}>
                    {meal.items.map((i) => i.name).join(', ')}
                  </Text>
                  <Text style={{ fontSize: 12, color: C.textSoft }}>
                    {Math.round(totals(meal.items).kcal)} kcal · {Math.round(totals(meal.items).protein)} g protein
                  </Text>
                </View>
                <Pressable accessibilityLabel="Delete meal" hitSlop={8} onPress={() => removeMeal(meal.id)}>
                  <Ionicons name="trash-outline" size={18} color={C.textMuted} />
                </Pressable>
              </View>
            ))}
          </Card>
        );
      })}
      {goal.note ? (
        <T soft small>
          {goal.note}
        </T>
      ) : null}
    </Screen>
  );
}

function MacroBar({ label, value, max, unit, color, track }: { label: string; value: number; max: number; unit: string; color: string; track: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 13, color: C.textSoft }}>{label}</Text>
        <Text style={{ fontSize: 13, color: C.text, fontWeight: '600' }}>
          {Math.round(value).toLocaleString()} / {max.toLocaleString()} {unit}
        </Text>
      </Row>
      <Progress value={value / max} color={value > max * 1.05 ? C.peachDark : color} track={track} />
    </View>
  );
}

const styles = StyleSheet.create({
  phase: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.lavenderSoft, borderRadius: R.pill, paddingVertical: 8, paddingHorizontal: 14 },
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderRadius: R.md, padding: S.md },
  round: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.skySoft, alignItems: 'center', justifyContent: 'center' },
  mealRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: S.sm, borderTopWidth: 1, borderTopColor: C.border },
});
