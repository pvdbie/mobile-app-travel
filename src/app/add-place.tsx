
import { useState } from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";

import { supabase } from "../../lib/supabase";

export default function AddPlaceScreen() {
  // ข้อมูลสถานที่
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("");
  const [dateTime, setDateTime] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  // รูปภาพ
  const [image, setImage] = useState<string | null>(null);

  // GPS
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  // Loading
  const [loading, setLoading] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  // =========================
  // เปิดกล้องถ่ายรูป
  // =========================

  const takePhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "แจ้งเตือน",
          "กรุณาอนุญาตให้เข้าถึงกล้อง"
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled) {
        setImage(result.assets[0].uri);
      }
    } catch (error: any) {
      Alert.alert("เกิดข้อผิดพลาด", error.message);
    }
  };

  // =========================
  // ตรวจจับ GPS
  // =========================

  const getCurrentLocation = async () => {
    try {
      setLocationLoading(true);

      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "แจ้งเตือน",
          "กรุณาอนุญาตให้เข้าถึงตำแหน่ง GPS"
        );
        return;
      }

      const position =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

      setLatitude(position.coords.latitude);
      setLongitude(position.coords.longitude);

      Alert.alert(
        "สำเร็จ",
        "ตรวจจับตำแหน่งเรียบร้อยแล้ว"
      );
    } catch (error: any) {
      Alert.alert(
        "เกิดข้อผิดพลาด",
        error.message || "ไม่สามารถตรวจจับตำแหน่งได้"
      );
    } finally {
      setLocationLoading(false);
    }
  };

  // =========================
  // บันทึกข้อมูลสถานที่
  // =========================

  const submitPlace = async () => {
    if (loading) return;

    // ตรวจสอบข้อมูล
    if (
      !name.trim() ||
      !location.trim() ||
      !category.trim()
    ) {
      Alert.alert(
        "แจ้งเตือน",
        "กรุณากรอกชื่อสถานที่ ที่ตั้ง และหมวดหมู่"
      );
      return;
    }

    if (!image) {
      Alert.alert(
        "แจ้งเตือน",
        "กรุณาถ่ายรูปสถานที่ก่อนส่งข้อมูล"
      );
      return;
    }

    if (latitude === null || longitude === null) {
      Alert.alert(
        "แจ้งเตือน",
        "กรุณากดใช้ตำแหน่ง GPS ก่อนส่งข้อมูล"
      );
      return;
    }

    setLoading(true);

    let uploadedPath: string | null = null;

    try {
      // 1. อ่านไฟล์รูปภาพ
      const response = await fetch(image);

      if (!response.ok) {
        throw new Error("ไม่สามารถอ่านไฟล์รูปภาพได้");
      }

      const arrayBuffer = await response.arrayBuffer();

      // 2. ตั้งชื่อไฟล์รูปภาพ
      const fileName = `${Date.now()}.jpg`;
      const filePath = `places/${fileName}`;

      // 3. อัปโหลดรูปไป Supabase Storage
      const { data: uploadData, error: uploadError } =
        await supabase.storage
          .from("place-images")
          .upload(filePath, arrayBuffer, {
            contentType: "image/jpeg",
            upsert: false,
          });

      if (uploadError) {
        throw uploadError;
      }

      uploadedPath = uploadData.path;

      // 4. สร้าง URL รูปภาพ
      const { data: imageData } = supabase.storage
        .from("place-images")
        .getPublicUrl(uploadData.path);

      // 5. บันทึกข้อมูลลงตาราง Locations
      const { error: insertError } = await supabase
        .from("Locations")
        .insert({
          name: name.trim(),
          location: location.trim(),
          category: category.trim(),
          date_time: dateTime.trim() || null,
          image: imageData.publicUrl,
          phonenumber: phoneNumber.trim() || null,
          latitude: latitude,
          longitude: longitude,
          average_rating: 0,
          status: "pending",
        });

      if (insertError) {
        throw insertError;
      }

      // 6. แจ้งผลสำเร็จ
      Alert.alert(
        "ส่งข้อมูลสำเร็จ",
        "เพิ่มสถานที่เรียบร้อยแล้ว ข้อมูลกำลังรอ Admin อนุมัติ"
      );

      // 7. ล้างข้อมูลในฟอร์ม
      setName("");
      setLocation("");
      setCategory("");
      setDateTime("");
      setPhoneNumber("");
      setImage(null);
      setLatitude(null);
      setLongitude(null);

    } catch (error: any) {
      // ลบรูปหากบันทึกข้อมูลไม่สำเร็จ
      if (uploadedPath) {
        const { error: removeError } =
          await supabase.storage
            .from("place-images")
            .remove([uploadedPath]);

        if (removeError) {
          console.error("ลบรูปไม่สำเร็จ:", removeError.message);
        }
      }

      console.error("Submit error:", error);

      Alert.alert(
        "บันทึกไม่สำเร็จ",
        error.message || "เกิดข้อผิดพลาดในการบันทึกข้อมูล"
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // UI
  // =========================

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>
        เพิ่มสถานที่ท่องเที่ยว
      </Text>

      <Text style={styles.subtitle}>
        แนะนำสถานที่ท่องเที่ยวให้คนอื่นได้รู้จัก
      </Text>

      {/* ชื่อสถานที่ */}
      <Text style={styles.label}>ชื่อสถานที่ *</Text>

      <TextInput
        style={styles.input}
        placeholder="เช่น วัดพระแก้ว"
        value={name}
        onChangeText={setName}
      />

      {/* ที่ตั้ง */}
      <Text style={styles.label}>ที่ตั้ง / จังหวัด *</Text>

      <TextInput
        style={styles.input}
        placeholder="เช่น กรุงเทพมหานคร"
        value={location}
        onChangeText={setLocation}
      />

      {/* หมวดหมู่ */}
      <Text style={styles.label}>หมวดหมู่ *</Text>

      <TextInput
        style={styles.input}
        placeholder="เช่น วัด, ธรรมชาติ, ทะเล"
        value={category}
        onChangeText={setCategory}
      />

      {/* เวลาเปิดปิด */}
      <Text style={styles.label}>เวลาเปิด-ปิด</Text>

      <TextInput
        style={styles.input}
        placeholder="เช่น 08:00 - 17:00 น."
        value={dateTime}
        onChangeText={setDateTime}
      />

      {/* ถ่ายรูป */}
      <Text style={styles.label}>
        รูปภาพสถานที่ *
      </Text>

      <TouchableOpacity
        style={styles.cameraButton}
        onPress={takePhoto}
        disabled={cameraLoading || loading}
      >
        <Text style={styles.cameraButtonText}>
          📷 เปิดกล้องถ่ายรูป
        </Text>
      </TouchableOpacity>

      {image && (
        <View style={styles.previewContainer}>
          <Image
            source={{ uri: image }}
            style={styles.preview}
          />

          <TouchableOpacity
            onPress={() => setImage(null)}
            disabled={loading}
            style={styles.removeButton}
          >
            <Text style={styles.removeButtonText}>
              ลบรูปภาพ / ถ่ายใหม่
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* เบอร์โทรศัพท์ */}
      <Text style={styles.label}>
        เบอร์โทรศัพท์
      </Text>

      <TextInput
        style={styles.input}
        placeholder="เช่น 02-123-4567"
        value={phoneNumber}
        onChangeText={setPhoneNumber}
        keyboardType="phone-pad"
      />

      {/* GPS */}
      <Text style={styles.label}>
        ตำแหน่งสถานที่ *
      </Text>

      <TouchableOpacity
        style={styles.gpsButton}
        onPress={getCurrentLocation}
        disabled={locationLoading || loading}
      >
        {locationLoading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.gpsButtonText}>
            📍 ใช้ตำแหน่ง GPS ปัจจุบัน
          </Text>
        )}
      </TouchableOpacity>

      {latitude !== null && longitude !== null && (
        <View style={styles.gpsInfo}>
          <Text style={styles.gpsSuccess}>
            ✓ ตรวจจับตำแหน่งสำเร็จ
          </Text>

          <Text style={styles.gpsText}>
            Latitude: {latitude}
          </Text>

          <Text style={styles.gpsText}>
            Longitude: {longitude}
          </Text>
        </View>
      )}

      {/* ปุ่มบันทึก */}
      <TouchableOpacity
        style={[
          styles.button,
          loading && styles.disabledButton,
        ]}
        onPress={submitPlace}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>
            ส่งข้อมูลสถานที่
          </Text>
        )}
      </TouchableOpacity>

    </ScrollView>
  );
}

// =========================
// Styles
// =========================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },

  content: {
    padding: 20,
    paddingBottom: 40,
  },

  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#2563EB",
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 25,
  },

  label: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 8,
    marginTop: 15,
    color: "#333",
  },

  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    padding: 13,
    fontSize: 15,
  },

  cameraButton: {
    backgroundColor: "#E0E7FF",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2563EB",
    borderStyle: "dashed",
  },

  cameraButtonText: {
    color: "#2563EB",
    fontSize: 16,
    fontWeight: "bold",
  },

  previewContainer: {
    marginTop: 15,
    alignItems: "center",
  },

  preview: {
    width: "100%",
    height: 220,
    borderRadius: 10,
  },

  removeButton: {
    marginTop: 10,
    padding: 10,
  },

  removeButtonText: {
    color: "#DC2626",
    fontWeight: "bold",
  },

  gpsButton: {
    backgroundColor: "#16A34A",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
  },

  gpsButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },

  gpsInfo: {
    backgroundColor: "#DCFCE7",
    padding: 15,
    borderRadius: 10,
    marginTop: 12,
  },

  gpsSuccess: {
    color: "#15803D",
    fontWeight: "bold",
    marginBottom: 8,
  },

  gpsText: {
    color: "#333",
    fontSize: 14,
    marginTop: 4,
  },

  button: {
    backgroundColor: "#2563EB",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 25,
  },

  disabledButton: {
    opacity: 0.6,
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});
