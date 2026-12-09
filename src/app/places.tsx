
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    Linking,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

// รูปแบบข้อมูลสถานที่
type Place = {
  id: number;
  name: string | null;
  location: string | null;
  category: string | null;
  image: string | null;
  average_rating: number | null;
  latitude: number | null;
  longitude: number | null;
  status: string | null;
};

export default function PlacesScreen() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ดึงข้อมูลสถานที่จาก Supabase
  const fetchPlaces = async () => {
    try {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("locations")
        .select("*")
        .eq("status", "approved")
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      setPlaces(data ?? []);

    } catch (err: any) {
      console.log("Fetch error:", err);

      setError(
        err.message || "ไม่สามารถโหลดข้อมูลสถานที่ได้"
      );

    } finally {
      setLoading(false);
    }
  };

  // เปิด Google Maps เพื่อนำทาง
  const openNavigation = async (place: Place) => {
    if (
      place.latitude === null ||
      place.longitude === null
    ) {
      Alert.alert(
        "ไม่พบพิกัด",
        "สถานที่นี้ยังไม่มีข้อมูล GPS"
      );
      return;
    }

    const url =
      `https://www.google.com/maps/dir/?api=1` +
      `&destination=${place.latitude},${place.longitude}` +
      `&travelmode=driving`;

    try {
      await Linking.openURL(url);
    } catch (error) {
      Alert.alert(
        "เกิดข้อผิดพลาด",
        "ไม่สามารถเปิด Google Maps ได้"
      );
    }
  };

  // โหลดข้อมูลเมื่อเปิดหน้า
  useEffect(() => {
    fetchPlaces();
  }, []);

  // กำลังโหลด
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color="#2563EB"
        />
        <Text>กำลังโหลดข้อมูล...</Text>
      </View>
    );
  }

  // เกิดข้อผิดพลาด
  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={fetchPlaces}
        >
          <Text style={styles.buttonText}>
            ลองอีกครั้ง
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      <Text style={styles.title}>
        สถานที่ท่องเที่ยว
      </Text>

      <FlatList
        data={places}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{
          paddingBottom: 20,
        }}
        ListEmptyComponent={
          <Text style={styles.empty}>
            ยังไม่มีสถานที่ท่องเที่ยวที่ได้รับอนุมัติ
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>

            {/* รูปภาพ */}
            {item.image ? (
              <Image
                source={{ uri: item.image }}
                style={styles.image}
              />
            ) : (
              <View style={styles.noImage}>
                <Text>ไม่มีรูปภาพ</Text>
              </View>
            )}

            {/* ข้อมูลสถานที่ */}
            <View style={styles.info}>

              <Text style={styles.name}>
                {item.name ?? "ไม่มีชื่อสถานที่"}
              </Text>

              <Text style={styles.location}>
                📍 {item.location ?? "ไม่ระบุสถานที่"}
              </Text>

              <Text style={styles.category}>
                หมวดหมู่: {item.category ?? "ไม่ระบุ"}
              </Text>

              <Text style={styles.rating}>
                ⭐ {item.average_rating ?? 0}
              </Text>

              {/* ปุ่มนำทาง */}
              <TouchableOpacity
                style={styles.navigationButton}
                onPress={() => openNavigation(item)}
              >
                <Text style={styles.navigationText}>
                  📍 นำทางไปยังสถานที่นี้
                </Text>
              </TouchableOpacity>

            </View>
          </View>
        )}
      />
    </View>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
    padding: 20,
  },

  title: {
    fontSize: 26,
    fontWeight: "bold",
    marginBottom: 20,
    color: "#2563EB",
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    marginBottom: 15,
    overflow: "hidden",
    elevation: 3,
  },

  image: {
    width: "100%",
    height: 180,
  },

  noImage: {
    width: "100%",
    height: 180,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#E5E7EB",
  },

  info: {
    padding: 15,
  },

  name: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 8,
  },

  location: {
    fontSize: 14,
    color: "#666",
    marginBottom: 5,
  },

  category: {
    fontSize: 14,
    color: "#666",
    marginBottom: 5,
  },

  rating: {
    fontSize: 15,
    marginTop: 5,
  },

  navigationButton: {
    backgroundColor: "#16A34A",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 15,
  },

  navigationText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  error: {
    color: "red",
    fontSize: 16,
  },

  empty: {
    textAlign: "center",
    marginTop: 30,
    color: "#666",
  },

  retryButton: {
    backgroundColor: "#2563EB",
    padding: 12,
    borderRadius: 8,
    marginTop: 15,
  },

  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});
