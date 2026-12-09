
import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function HomeScreen() {
  return (
    <View style={styles.container}>

      <Text style={styles.title}>Travel Review</Text>

      <Text style={styles.subtitle}>
        ค้นพบสถานที่ท่องเที่ยวที่น่าสนใจ
      </Text>

      <Link href="/places" asChild>
        <Pressable style={styles.button}>
          <Text style={styles.buttonText}>
            สถานที่ท่องเที่ยว
          </Text>
        </Pressable>
      </Link>

      <Link href="/add-place" asChild>
        <Pressable style={styles.button}>
          <Text style={styles.buttonText}>
            ดูแผนที่
          </Text>
        </Pressable>
      </Link>

      <Link href="/review" asChild>
        <Pressable style={styles.button}>
          <Text style={styles.buttonText}>
            เขียนรีวิว
          </Text>
        </Pressable>
      </Link>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#2563EB",
    marginBottom: 10,
  },

  subtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 35,
  },

  button: {
    backgroundColor: "#2563EB",
    width: "100%",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 15,
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});
