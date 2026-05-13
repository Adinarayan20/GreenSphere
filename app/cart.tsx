import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useIsFocused, useNavigation, useRoute } from "@react-navigation/native";
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import i18n from "../i18n";
import { emitCartChange } from "../lib/cartEvents";

const STORAGE_KEY = "@myapp_cart";

const CartScreen = () => {
  const [cart, setCart] = useState<any[]>([]);
  const isFocused = useIsFocused();
  const navigation = useNavigation();
  const route = useRoute();
  const router = useRouter();

  const loadCart = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      setCart(parsed);
    } catch (e) {
      console.warn("Failed to load cart", e);
      setCart([]);
    }
  }, []);

  const mergeRouteItem = useCallback(async () => {
    try {
      const newItem = (route.params as any)?.newItem;
      if (!newItem) return;
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      const idx = parsed.findIndex(
        (c: any) => String(c.id) === String(newItem.id) && c.selectedMode === newItem.selectedMode
      );
      if (idx >= 0) {
        parsed[idx] = { ...parsed[idx], quantity: (parsed[idx].quantity || 1) + (newItem.quantity || 1) };
      } else {
        parsed.push(newItem);
      }
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      navigation.setParams?.({ newItem: undefined } as any);
      setCart(parsed);
    } catch (e) {
      console.warn("mergeRouteItem error", e);
    }
  }, [route, navigation]);

  useEffect(() => {
    if (isFocused) {
      mergeRouteItem().then(loadCart);
    }
  }, [isFocused, loadCart, mergeRouteItem]);

  const saveCart = async (nextCart: any[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextCart));
      setCart(nextCart);
      emitCartChange(); // keep tab badge + home badge in sync
    } catch (e) {
      console.warn("saveCart error", e);
    }
  };

  const updateQuantity = (id: any, mode: string, qty: number) => {
    const next = cart.map((c) =>
      String(c.id) === String(id) && c.selectedMode === mode ? { ...c, quantity: Math.max(0, qty) } : c
    );
    const filtered = next.filter((c) => (c.quantity || 0) > 0);
    saveCart(filtered);
  };

  const removeItem = (id: any, mode: string) => {
    const next = cart.filter((c) => !(String(c.id) === String(id) && c.selectedMode === mode));
    saveCart(next);
  };

  const clearCart = () => {
    Alert.alert(i18n.t('clear_cart'), i18n.t('remove_all_items'), [
      { text: i18n.t('cancel'), style: "cancel" },
      {
        text: i18n.t('clear'),
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.removeItem(STORAGE_KEY);
          setCart([]);
          emitCartChange(); // reset badges
        },
      },
    ]);
  };

  const subtotal = cart.reduce((s, it) => s + ((it.selectedPrice || 0) * (it.quantity || 1)), 0);
  const deliveryCharges = subtotal > 500 ? 0 : (cart.length > 0 ? 40 : 0);
  const total = subtotal + deliveryCharges;

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.cardContent}>
        {item.image ? (
          <Image source={{ uri: item.image }} style={styles.image} />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Ionicons name="image-outline" size={24} color="#9CA3AF" />
          </View>
        )}

        <View style={styles.info}>
          <View style={styles.infoTop}>
            <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
            <TouchableOpacity onPress={() => removeItem(item.id, item.selectedMode)}>
              <Ionicons name="trash-outline" size={20} color="#EF4444" />
            </TouchableOpacity>
          </View>

          <Text style={styles.modeText}>
            {item.selectedMode === "rent" ? `${i18n.t('rental')} (${item.rentalDuration || 1} Days)` : i18n.t('buy')}
          </Text>

          <View style={styles.priceRow}>
            <Text style={styles.price}>₹{(item.selectedPrice * (item.quantity || 1)).toLocaleString("en-IN")}</Text>
            <View style={styles.quantityControl}>
              <TouchableOpacity
                style={styles.qtyAction}
                onPress={() => updateQuantity(item.id, item.selectedMode, (item.quantity || 1) - 1)}
              >
                <Ionicons name="remove" size={16} color="#1F2937" />
              </TouchableOpacity>
              <Text style={styles.qtyText}>{item.quantity || 1}</Text>
              <TouchableOpacity
                style={styles.qtyAction}
                onPress={() => updateQuantity(item.id, item.selectedMode, (item.quantity || 1) + 1)}
              >
                <Ionicons name="add" size={16} color="#1F2937" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Premium Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.hdrBtn}>
          <Ionicons name="chevron-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{i18n.t('cart')}</Text>
        {cart.length > 0 ? (
          <TouchableOpacity onPress={clearCart} style={styles.clearBtn}>
            <Text style={styles.clearBtnText}>{i18n.t('clear')}</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {cart.length === 0 ? (
        <View style={styles.emptyRoot}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="cart-outline" size={60} color="#9CA3AF" />
          </View>
          <Text style={styles.emptyTitle}>{i18n.t('cart_empty')}</Text>
          <Text style={styles.emptyDesc}>{i18n.t('cart_empty_desc')}</Text>
          <TouchableOpacity
            style={styles.startButton}
            onPress={() => router.replace('/tabs/home')}
            activeOpacity={0.8}
          >
            <Text style={styles.startButtonText}>{i18n.t('start_shopping')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={cart}
            keyExtractor={(it) => `${it.id}_${it.selectedMode}`}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          />

          {/* Summary Footer */}
          <View style={styles.footer}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{i18n.t('total')}</Text>
              <Text style={styles.summaryValue}>₹{subtotal.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Shipping Charges</Text>
              <Text style={[styles.summaryValue, deliveryCharges === 0 && { color: '#10B981' }]}>
                {deliveryCharges === 0 ? 'FREE' : `₹${deliveryCharges}`}
              </Text>
            </View>
            <View style={[styles.summaryRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Payable Amount</Text>
              <Text style={styles.totalValue}>₹{total.toLocaleString('en-IN')}</Text>
            </View>

            <TouchableOpacity
              style={styles.checkoutButton}
              onPress={() => {
                // @ts-ignore
                navigation.navigate('checkout/address', {
                  items: JSON.stringify(cart.map((item: any) => ({
                    id: item.id,
                    name: item.name,
                    price: item.selectedPrice || 0,
                    quantity: item.quantity || 1,
                    mode: item.selectedMode === 'rent' ? 'rent' : 'buy',
                    rentalPrice: item.selectedMode === 'rent' ? item.selectedPrice : undefined,
                    rentalDuration: item.rentalDuration,
                    lateFinePerDay: item.lateFinePerDay,
                    imageUrl: item.image,
                  }))),
                  total: total.toString(),
                });
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.checkoutText}>{i18n.t('checkout')}</Text>
              <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  hdrBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1F2937',
  },
  clearBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  clearBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#EF4444',
  },
  emptyRoot: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#FFFFFF',
  },
  emptyIconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#1F2937',
    marginBottom: 12,
  },
  emptyDesc: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
  },
  startButton: {
    backgroundColor: '#1F2937',
    paddingVertical: 18,
    paddingHorizontal: 40,
    borderRadius: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  list: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    marginBottom: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardContent: {
    flexDirection: 'row',
  },
  image: {
    width: 90,
    height: 90,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  imagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'space-between',
  },
  infoTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  name: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1F2937',
    flex: 1,
    marginRight: 8,
  },
  modeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10B981',
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1F2937',
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
  },
  qtyAction: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyText: {
    fontSize: 14,
    fontWeight: '800',
    marginHorizontal: 12,
    color: '#1F2937',
  },
  footer: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    paddingBottom: 40,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '700',
  },
  totalRow: {
    marginTop: 8,
    marginBottom: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1F2937',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '900',
    color: '#10B981',
  },
  checkoutButton: {
    backgroundColor: '#1F2937',
    paddingVertical: 18,
    borderRadius: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
  checkoutText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});

export default CartScreen;
