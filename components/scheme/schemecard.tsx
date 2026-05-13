import React from "react";
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface SchemeCardProps {
  name: string;
  summary: string;
  tags?: string[];
  imageUrl?: string;
  onPress?: () => void;
}

/**
 * Multi-color palette for tags
 */
const TAG_COLORS = [
  { bg: "#E0F2FE", text: "#0369A1" }, // Blue
  { bg: "#DCFCE7", text: "#166534" }, // Green
  { bg: "#FFEDD5", text: "#9A3412" }, // Orange
  { bg: "#F3E8FF", text: "#6B21A8" }, // Purple
  { bg: "#CCFBF1", text: "#115E59" }, // Teal
];

/**
 * Default government-scheme icon
 */
const DEFAULT_GOVT_ICON =
  "https://cdn-icons-png.flaticon.com/512/2331/2331941.png";

const SchemeCard: React.FC<SchemeCardProps> = ({
  name,
  summary,
  tags = [],
  imageUrl,
  onPress,
}) => {
  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.9}
    >
      {/* LEFT : TEXT */}
      <View style={styles.textContainer}>
        <Text style={styles.name} numberOfLines={2}>
          {name}
        </Text>

        <Text style={styles.summary} numberOfLines={3}>
          {summary}
        </Text>

        <View style={styles.tagRow}>
          {tags.map((tag, index) => {
            const color = TAG_COLORS[index % TAG_COLORS.length];
            return (
              <View
                key={`${tag}-${index}`}
                style={[styles.tag, { backgroundColor: color.bg }]}
              >
                <Text style={[styles.tagText, { color: color.text }]}>
                  {tag}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* RIGHT : IMAGE */}
      <View style={styles.imageWrapper}>
        <Image
          source={{ uri: imageUrl || DEFAULT_GOVT_ICON }}
          style={styles.image}
        />
      </View>
    </TouchableOpacity>
  );
};

export default SchemeCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    padding: 18,
    borderRadius: 20,
    marginHorizontal: 0,
    marginVertical: 10,
    flexDirection: "row",
    shadowColor: "#3BB143",
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 5 },
    shadowRadius: 10,
    elevation: 6,
  },
  textContainer: {
    flex: 1,
    paddingRight: 10,
  },
  name: {
    fontSize: 16,
    fontWeight: "800",
    color: "#111827",
    lineHeight: 22,
  },
  summary: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 6,
    lineHeight: 18,
  },
  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 10,
    gap: 6,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tagText: {
    fontSize: 11,
    fontWeight: "600",
  },
  imageWrapper: {
    width: 80,
    height: 80,
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  image: {
    width: "80%",
    height: "80%",
    resizeMode: "contain",
  },
});
