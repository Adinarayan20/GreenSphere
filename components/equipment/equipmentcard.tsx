import { Ionicons } from "@expo/vector-icons";
import * as Haptics from 'expo-haptics';
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { getEquipmentImageUrl } from "../../lib/equipmentImageMapping";

interface EquipmentCardProps {
  id?: string | number;
  item: any;
  onPress?: () => void;
  onAddToCart?: () => void;
  cartItem?: { quantity?: number; selectedMode?: string } | null;
  onInc?: () => void;
  onRemove?: () => void;
}

const EquipmentCard: React.FC<EquipmentCardProps> = ({
  id,
  item,
  onPress,
  onAddToCart,
  cartItem,
  onInc,
  onRemove,
}) => {
  const [imageError, setImageError] = useState(false);

  const getImageUrl = (): string | null => {
    if (id) {
      const driveUrl = getEquipmentImageUrl(String(id));
      if (driveUrl) return driveUrl;
    }
    const uri = item.image_url || item.imageUrl || item.cloudinary_id || item.public_id;
    if (uri && (uri.startsWith('http') || uri.startsWith('https'))) return uri;
    return null;
  };

  const finalImageUrl = getImageUrl();
  const category = (item.category || item.type || "Industrial").toUpperCase();
  const title = item.name || item.title || "Unnamed Equipment";
  const price = typeof item.price === "number" ? item.price : parseFloat(item.price) || 0;
  const isAvailable = item.is_available ?? true;

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      style={styles.card}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
      }}
    >
      <View style={styles.imageBox}>
        {finalImageUrl && !imageError ? (
          <Image
            source={{ uri: finalImageUrl }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="construct" size={32} color="#94A3B8" />
          </View>
        )}

        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.05)']}
          style={StyleSheet.absoluteFillObject}
        />

        {!isAvailable && (
          <View style={styles.outOfStock}>
            <Text style={styles.outOfStockText}>SOLD OUT</Text>
          </View>
        )}

        {item.is_featured && (
          <View style={styles.featuredBadge}>
            <Ionicons name="star" size={10} color="#FCD34D" />
            <Text style={styles.featuredText}>TOP PICK</Text>
          </View>
        )}
      </View>

      <View style={styles.content}>
        <View style={styles.infoBox}>
          <Text style={styles.catLabel} numberOfLines={1}>{category}</Text>
          <Text style={styles.nameLabel} numberOfLines={2}>{title}</Text>
        </View>

        <View style={styles.priceBox}>
          <View style={{ flex: 1 }}>
            <Text style={styles.priceLabel}>BUY</Text>
            <Text style={styles.priceValue}>₹{price.toLocaleString("en-IN")}</Text>
          </View>
          {((item.rental_price_daily > 0 || item.rent > 0) && price >= 2000) && (
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.priceLabel}>RENT</Text>
              <Text style={[styles.priceValue, { color: '#0EA5E9' }]}>
                ₹{(item.rental_price_daily || item.rent || 0).toLocaleString("en-IN")}/D
              </Text>
            </View>
          )}
        </View>

        <View style={styles.actionBox}>
          {cartItem ? (
            <View style={styles.qtyContainerFull}>
              <TouchableOpacity onPress={onRemove} style={styles.qtyBtnLarge}>
                <Ionicons name="remove" size={18} color="#475569" />
              </TouchableOpacity>
              <Text style={styles.qtyValLarge}>{cartItem.quantity}</Text>
              <TouchableOpacity onPress={onInc} style={styles.qtyBtnPrimaryLarge}>
                <Ionicons name="add" size={18} color="#FFF" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.addBtnWide, !isAvailable && styles.addBtnDisabledWide]}
              onPress={(e) => {
                e.stopPropagation();
                onAddToCart?.();
              }}
              disabled={!isAvailable}
            >
              <Text style={[styles.addBtnText, !isAvailable && { color: '#94A3B8' }]}>
                {isAvailable ? "Add to Cart" : "Out of Stock"}
              </Text>
              {isAvailable && <Ionicons name="cart-outline" size={16} color="#FFF" style={{ marginLeft: 6 }} />}
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFF",
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  imageBox: {
    width: "100%",
    height: 150,
    backgroundColor: "#F8FAFC",
  },
  image: { width: "100%", height: "100%" },
  placeholder: { flex: 1, justifyContent: "center", alignItems: "center" },

  outOfStock: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  outOfStockText: { fontSize: 10, fontWeight: "900", color: "#64748B", letterSpacing: 1 },

  featuredBadge: {
    position: "absolute", top: 12, left: 12,
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(30,41,59,0.9)',
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6,
  },
  featuredText: { fontSize: 8, fontWeight: "900", color: "#FFF", marginLeft: 4, letterSpacing: 0.5 },

  content: { padding: 12 },
  infoBox: { marginBottom: 8 },
  catLabel: { fontSize: 9, fontWeight: "800", color: "#94A3B8", letterSpacing: 1, marginBottom: 2 },
  nameLabel: { fontSize: 14, fontWeight: "800", color: "#1E293B", height: 36 },

  priceBox: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  priceLabel: { fontSize: 8, fontWeight: "800", color: "#94A3B8", marginBottom: 2, letterSpacing: 0.5 },
  priceValue: { fontSize: 13, fontWeight: "900", color: "#059669" },

  actionBox: { width: '100%' },
  addBtnWide: {
    height: 40, borderRadius: 12, backgroundColor: '#059669',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#059669', shadowOpacity: 0.2, shadowRadius: 8, elevation: 2,
  },
  addBtnDisabledWide: { backgroundColor: '#F1F5F9', elevation: 0 },
  addBtnText: { color: '#FFF', fontSize: 12, fontWeight: '800' },

  qtyContainerFull: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 2 },
  qtyBtnLarge: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center' },
  qtyBtnPrimaryLarge: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#1E293B', justifyContent: 'center', alignItems: 'center' },
  qtyValLarge: { fontSize: 14, fontWeight: '800', color: '#1E293B' },
});

export default EquipmentCard;
