import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useGroups } from '../groups/sync';
import { C, S } from '../theme';
import { Button } from '../components/ui';

export default function QRScan({ navigation }) {
  const groups = useGroups();
  const [perm, requestPerm] = useCameraPermissions();
  const [msg, setMsg] = useState('');
  const lock = useRef(false);

  const onScan = ({ data }) => {
    if (lock.current) return;
    lock.current = true;
    const r = groups.joinGroup(String(data));
    if (r.group || r.tag) {
      navigation.replace('GroupDetail', { tag: r.group ? r.group.tag : r.tag });
      return;
    }
    setMsg(r.error);
    setTimeout(() => (lock.current = false), 2000);
  };

  if (!perm) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {perm.granted ? (
        <View style={{ height: 360, margin: 16, borderRadius: 20, overflow: 'hidden', backgroundColor: '#000' }}>
          <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={onScan} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 60, right: 60, top: 60, bottom: 60, borderWidth: 3, borderColor: '#fff', borderRadius: 16 }} />
        </View>
      ) : (
        <View style={[S.card, { marginTop: 16 }]}>
          <Text style={[S.body, { marginBottom: 12 }]}>Allow the camera to scan a group invite QR code.</Text>
          <Button title="Allow camera" onPress={requestPerm} />
        </View>
      )}
      <Text style={[S.body, { marginHorizontal: 16, color: msg ? C.danger : C.sub }]}>{msg || 'Point the camera at the invite QR on your friend’s phone.'}</Text>
    </View>
  );
}
