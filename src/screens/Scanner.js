import React, { useRef, useState } from 'react';
import { View, Text, TextInput, ActivityIndicator, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { C, S } from '../theme';
import { Button } from '../components/ui';
import { lookupBarcode } from '../openfoodfacts';
import { useStore } from '../store';

export default function Scanner({ navigation, route }) {
  const { date, meal } = route.params;
  const { state } = useStore();
  const [perm, requestPerm] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [manual, setManual] = useState('');
  const [missing, setMissing] = useState(null);
  const lock = useRef(false);

  const handle = async (code) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMsg('');
    setMissing(null);
    // your own foods saved with this barcode come first, and work offline
    const mine = state.customFoods.find((f) => f.barcode === code);
    if (mine) {
      navigation.replace('FoodDetail', { food: mine, date, meal });
      return;
    }
    try {
      const food = await lookupBarcode(code);
      if (food) {
        navigation.replace('FoodDetail', { food, date, meal });
        return;
      }
      setMissing(code);
      setMsg(`Barcode ${code} isn't in Open Food Facts yet.`);
    } catch (e) {
      setMsg('No connection. Barcode lookup needs internet; you can create the food instead.');
      setMissing(code);
    }
    setBusy(false);
    setTimeout(() => (lock.current = false), 1500);
  };

  if (!perm) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {perm.granted ? (
        <View style={{ height: 320, margin: 16, borderRadius: 20, overflow: 'hidden', backgroundColor: '#000' }}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
            onBarcodeScanned={busy ? undefined : ({ data }) => handle(String(data))}
          />
          <View pointerEvents="none" style={{ position: 'absolute', left: 40, right: 40, top: 120, height: 80, borderWidth: 3, borderColor: '#fff', borderRadius: 12 }} />
          {busy && <ActivityIndicator color="#fff" size="large" style={{ position: 'absolute', alignSelf: 'center', top: 140 }} />}
        </View>
      ) : (
        <View style={[S.card, { marginTop: 16 }]}>
          <Text style={[S.body, { marginBottom: 12 }]}>Nutramax needs the camera to read barcodes. Nothing is recorded or uploaded.</Text>
          <Button title="Allow camera" onPress={requestPerm} />
        </View>
      )}

      {!!msg && <Text style={[S.body, { marginHorizontal: 16, marginBottom: 10 }]}>{msg}</Text>}
      {missing && (
        <Button
          title="Create this food"
          style={{ marginHorizontal: 16, marginBottom: 12 }}
          onPress={() => navigation.replace('CustomFood', { date, meal, barcode: missing })}
        />
      )}

      <View style={S.card}>
        <Text style={[S.label, { marginBottom: 6 }]}>Or type the barcode number</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput style={[S.input, { flex: 1 }]} keyboardType="number-pad" value={manual} onChangeText={setManual} placeholder="8901234567890" />
          <Button title="Look up" disabled={manual.length < 8 || busy} onPress={() => { lock.current = false; handle(manual.trim()); }} />
        </View>
      </View>
    </View>
  );
}
