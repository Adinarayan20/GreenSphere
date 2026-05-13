// components/CropCard.tsx
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from 'expo-haptics';
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  Animated,
  Dimensions,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type Props = {
  item: any;
  onPress?: () => void;
  style?: any;
};

const { width } = Dimensions.get("window");

// Card width: 2 columns with 16px edges + 12px gap
const CARD_WIDTH = (width - 44) / 2;
// Fixed image height: 4:5 portrait ratio (like Myntra/Instagram product cards)
const IMAGE_HEIGHT = CARD_WIDTH * 1.2;
// Fixed info section height — always the same regardless of content
const INFO_HEIGHT = 72;
// Total card height is always fixed
const CARD_HEIGHT = IMAGE_HEIGHT + INFO_HEIGHT;

export default function CropCard({ item, onPress, style }: Props) {
  const [imgError, setImgError] = useState(false);
  const [hasTriedFallback, setHasTriedFallback] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);

  const primaryUri = item?.image_url ?? item?.image ?? item?.resolvedImageUrl ?? null;
  const cropName = item?.name ? encodeURIComponent(item.name.split(' ')[0]) : 'crop';
  const fallbackUri = `https://loremflickr.com/320/400/${cropName},plant,agriculture/all`;

  const handleImageError = () => {
    if (!hasTriedFallback && primaryUri) {
      setHasTriedFallback(true);
    } else {
      setImgError(true);
    }
  };

  const activeUri = (!hasTriedFallback && primaryUri) ? primaryUri : fallbackUri;
  const showImage = (primaryUri || hasTriedFallback) && !imgError;

  // Clean category label — max 10 chars
  const category = (item?.category || 'Crop').toUpperCase().slice(0, 12);

  // Clean crop name — handled via numberOfLines={1} + ellipsis
  const cropDisplayName = item?.name ?? "Crop";

  return (
    <Animated.View style={[styles.card, style]}>
      <TouchableOpacity
        style={styles.inner}
        activeOpacity={0.92}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress?.();
        }}
      >
        {/* === IMAGE SECTION (fixed height) === */}
        <View style={styles.imageSection}>
          {showImage ? (
            <Image
              source={{ uri: activeUri }}
              style={styles.image}
              resizeMode="cover"
              onError={handleImageError}
            />
          ) : (
            <LinearGradient
              colors={['#F0FDF4', '#D1FAE5', '#A7F3D0']}
              style={styles.placeholder}
            >
              <Ionicons name="leaf-outline" size={36} color="#059669" />
            </LinearGradient>
          )}

          {/* Favourite button — always top-right */}
          <TouchableOpacity
            style={styles.favBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setIsFavorite(!isFavorite);
            }}
          >
            <Ionicons
              name={isFavorite ? "heart" : "heart-outline"}
              size={16}
              color={isFavorite ? "#EF4444" : "#6B7280"}
            />
          </TouchableOpacity>

          {/* Trending badge — only if rare, top-left */}
          {item?.isRare && (
            <View style={styles.trendingBadge}>
              <Text style={styles.trendingText}>🔥 HOT</Text>
            </View>
          )}
        </View>

        {/* === INFO SECTION (fixed height, no wrapping) === */}
        <View style={styles.infoSection}>
          <Text style={styles.category} numberOfLines={1}>{category}</Text>
          <Text style={styles.name} numberOfLines={1}>{cropDisplayName}</Text>
          <Text style={styles.season} numberOfLines={1}>
            {item?.season || item?.suitability || "All Season"}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,   // ← FIXED HEIGHT — cards are always uniform
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    marginBottom: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 4,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  inner: {
    flex: 1,
  },

  // Image section — fixed height, never grows
  imageSection: {
    width: "100%",
    height: IMAGE_HEIGHT,
    backgroundColor: "#F9FAFB",
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  placeholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },

  // Favourite button
  favBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },

  // Trending badge
  trendingBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  trendingText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#D97706",
  },

  // Info section — FIXED height, clips overflow via numberOfLines
  infoSection: {
    height: INFO_HEIGHT,
    paddingHorizontal: 11,
    paddingTop: 9,
    paddingBottom: 8,
    justifyContent: "flex-start",
    backgroundColor: "#FFFFFF",
  },
  category: {
    fontSize: 9,
    fontWeight: "800",
    color: "#9CA3AF",
    letterSpacing: 0.8,
    marginBottom: 3,
    textTransform: "uppercase",
  },
  name: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
    letterSpacing: -0.1,
    marginBottom: 4,
  },
  season: {
    fontSize: 11,
    color: "#6B7280",
    fontWeight: "500",
  },
});
