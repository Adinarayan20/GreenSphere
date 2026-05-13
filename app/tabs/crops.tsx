import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  Image,
  ListRenderItem,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { onCartChange } from '../../lib/cartEvents';
// Import the components
import { collection, DocumentData, limit, onSnapshot, orderBy, query, QuerySnapshot } from 'firebase/firestore';
import { getDownloadURL, ref as storageRef } from 'firebase/storage';
import CropDetailContent from '../../components/crop/cropdetail';
import { getMappedImage } from '../../constants/CropImages';
import { db, storage } from '../../lib/firebase';

// --- Type Definitions ---
type Crop = {
  id: string;
  name: string;
  category?: string;
  scientificName?: string;
  suitability?: string;
  isRare?: boolean; // Added isRare for filtering
  resolvedImageUrl?: string | null;
  imageUrl?: string;
  imagePath?: string;
  [k: string]: any
};

type CropCategoryGroup = {
  category: string;
  items: Crop[];
};

type TopItem = {
  category: string;
  item: Crop;
};

type ViewState = 'list' | 'category' | 'detail' | 'scheme';

type Filters = {
  category: string | null;
  isRare: boolean | null;
};

const { width } = Dimensions.get('window');
const TOP_CARD_WIDTH = width * 0.85;
const TOP_CARD_HEIGHT = 200;

const STORY_CATEGORIES = [
  { id: 'All', name: 'All Crops', emoji: '🌈', color: '#F3F4F6' },
  { id: 'Fruit', name: 'Fruits', emoji: '🍎', color: '#FFF1F2' },
  { id: 'Vegetable', name: 'Vegetables', emoji: '🥦', color: '#F0FDF4' },
  { id: 'Spice', name: 'Spices', emoji: '🌶️', color: '#FFF7ED' },
  { id: 'Grain', name: 'Grains', emoji: '🌾', color: '#FEFCE8' },
  { id: 'Herb', name: 'Herbs', emoji: '🌿', color: '#F0FDF4' },
  { id: 'Pulse', name: 'Pulses', emoji: '🥜', color: '#FAF5FF' },
];


// --- Component Start ---
export default function CropScreen() {
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // New Filter States
  const [isFilterMenuVisible, setIsFilterMenuVisible] = useState(false);
  const [activeFilters, setActiveFilters] = useState<Filters>({
    category: null,
    isRare: null,
  });

  // States for Conditional Rendering (restored)
  const [viewState, setViewState] = useState<ViewState>('list');
  const [selectedCrop, setSelectedCrop] = useState<Crop | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<CropCategoryGroup | null>(null);
  const [selectedScheme, setSelectedScheme] = useState<any>(null);

  const navigation = useNavigation();
  const router = useRouter();
  const scrollY = useRef(new Animated.Value(0)).current;

  // Global Cart Count for Header
  const [cartCount, setCartCount] = useState(0);
  useEffect(() => {
    const loadC = async () => {
      try {
        const raw = await AsyncStorage.getItem("@myapp_cart");
        const parsed = raw ? JSON.parse(raw) : [];
        setCartCount(parsed.reduce((s: number, it: any) => s + (it.quantity || 0), 0));
      } catch (_) { }
    };
    loadC();
    const unsub = onCartChange(loadC);
    return () => { unsub(); };
  }, []);

  const CartCountBadge = () => cartCount > 0 ? (
    <View style={styles.notifDot}>
      <Text style={{ fontSize: 8, color: '#fff', fontWeight: '900' }}>{cartCount > 9 ? '9+' : cartCount}</Text>
    </View>
  ) : null;

  // Header Animation
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 50],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const headerTranslateY = scrollY.interpolate({
    inputRange: [0, 50],
    outputRange: [0, -20],
    extrapolate: 'clamp',
  });

  // --- Data & Image Resolution (Unchanged) ---
  const resolveImageForDoc = async (doc: DocumentData): Promise<string | null> => {
    try {
      if (doc.imageUrl) return doc.imageUrl as string;
      if (doc.imagePath) return await getDownloadURL(storageRef(storage, doc.imagePath));
    } catch (e) {
      // console.warn('resolve image:', e);
    }
    return null;
  };

  // Helper function to convert Google Drive link to direct image URL
  const convertGoogleDriveUrl = (url: string): string => {
    if (!url) return url;

    // Check if it's a Google Drive URL
    if (url.includes('drive.google.com')) {
      // Extract file ID from various Google Drive URL formats
      let fileId = '';

      // Format 1: https://drive.google.com/file/d/{FILE_ID}/view
      const match1 = url.match(/\/file\/d\/([^\/]+)/);
      if (match1) {
        fileId = match1[1];
      }

      // Format 2: https://drive.google.com/open?id={FILE_ID}
      const match2 = url.match(/[?&]id=([^&]+)/);
      if (match2) {
        fileId = match2[1];
      }

      // Format 3: https://drive.google.com/uc?id={FILE_ID}
      const match3 = url.match(/uc\?.*id=([^&]+)/);
      if (match3) {
        fileId = match3[1];
      }

      if (fileId) {
        // Return direct download URL format that works with React Native Image
        return `https://drive.google.com/uc?export=view&id=${fileId}`;
      }
    }

    return url;
  };

  // Helper function to generate fallback image URL from Pollinations.ai (AI Generated)
  const generateFallbackImageUrl = (cropName: string, category?: string): string => {
    // Generate a specific prompt for the crop
    const prompt = `fresh ${cropName} ${category || 'crop'} agriculture farm photography high quality`;
    const encodedPrompt = encodeURIComponent(prompt);
    // Pollinations.ai generates images on the fly based on the prompt
    return `https://image.pollinations.ai/prompt/${encodedPrompt}?nologo=true`;
  };

  useEffect(() => {
    // ... (Data fetching logic remains the same)
    setLoading(true);
    const q = query(collection(db, 'crops'), orderBy('name'), limit(500));

    const unsub = onSnapshot(q, async (snap: QuerySnapshot<DocumentData>) => {
      try {
        const list: Crop[] = await Promise.all(
          snap.docs.map(async (d) => {
            const data = d.data();
            const resolvedImageUrl = await resolveImageForDoc(data);
            const cropName = data.name ?? 'Untitled';
            const category = data.category ?? data.categoryName ?? 'Uncategorized';

            // 1. Check explicit map (Highest Priority)
            const cropId = String(data.id || d.id);
            const mappedImage = getMappedImage(cropId) || getMappedImage(cropName);

            if (cropName.includes("Rice")) {
              console.log('[Debug] Resolving:', cropName, 'ID:', cropId, 'Mapped:', mappedImage);
            }

            // 2. Check Firebase/Resolved URL
            let imageUrl = mappedImage || resolvedImageUrl || data.imageUrl || data.imagePath;
            if (imageUrl && !mappedImage) {
              imageUrl = convertGoogleDriveUrl(imageUrl);
            }

            // Use fallback image if still no image
            const finalImageUrl = imageUrl || generateFallbackImageUrl(cropName, category);

            return {
              id: d.id,
              name: cropName,
              category: category,
              scientificName: data.scientificName,
              suitability: data.suitability,
              isRare: data.isRare ?? false,
              imageUrl: data.imageUrl,
              imagePath: data.imagePath,
              resolvedImageUrl: finalImageUrl, // Use converted Google Drive URL or fallback
              ...data,
            } as Crop;
          })
        );
        setCrops(list);
        setLoading(false);
        setRefreshing(false);
      } catch (e: any) {
        console.error("Data processing error:", e);
        setError('Failed to process crop data.');
        setLoading(false);
        setRefreshing(false);
      }
    }, (err) => {
      console.error('onSnapshot error', err);
      setError(err?.message ?? 'Failed to fetch crops');
      setLoading(false);
      setRefreshing(false);
    });

    return () => unsub();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 700);
  }, []);


  /**
   * Filtered and Grouped Crops: Applies search and active filters.
   */
  const groupedByCategory: CropCategoryGroup[] = useMemo(() => {
    let filteredCrops = crops;
    const queryLower = searchQuery.toLowerCase();

    // 1. Apply Search Query
    filteredCrops = filteredCrops.filter(crop =>
      crop.name.toLowerCase().includes(queryLower) ||
      crop.category?.toLowerCase().includes(queryLower) ||
      crop.scientificName?.toLowerCase().includes(queryLower)
    );

    // 2. Apply Active Filters
    if (activeFilters.category) {
      filteredCrops = filteredCrops.filter(crop =>
        // Flexible match for Fruit/Fruits etc.
        crop.category?.toLowerCase().startsWith(activeFilters.category!.toLowerCase())
      );
    }
    if (activeFilters.isRare !== null) {
      filteredCrops = filteredCrops.filter(crop =>
        (crop.isRare ?? false) === activeFilters.isRare
      );
    }

    // 3. Group the filtered crops and pre-shuffle each category slice (stable across re-renders)
    const map = new Map<string, Crop[]>();
    for (const c of filteredCrops) {
      const cat = (c.category && String(c.category).trim()) || 'Uncategorized';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(c);
    }
    return Array.from(map.entries()).map(([category, items]) => ({
      category,
      items,
      // Pre-shuffle a 10-item display slice so FlatList doesn't re-shuffle on every render
      shuffledPreview: [...items].sort(() => Math.random() - 0.5).slice(0, 10),
    }));
  }, [crops, searchQuery, activeFilters]); // DEPENDS on activeFilters

  const topPerCategory: TopItem[] = useMemo(() => {
    // Define the specific categories we want to show
    const targetCategories = ['Fruit', 'Vegetable', 'Spice', 'Herb'];

    // Get one crop from each target category
    const selectedCrops: TopItem[] = [];

    targetCategories.forEach(targetCat => {
      const categoryGroup = groupedByCategory.find(
        ({ category }) => category.toLowerCase() === targetCat.toLowerCase()
      );

      if (categoryGroup && categoryGroup.items.length > 0) {
        // Pick a random crop from this category
        const randomIndex = Math.floor(Math.random() * categoryGroup.items.length);
        selectedCrops.push({
          category: categoryGroup.category,
          item: categoryGroup.items[randomIndex]
        });
      }
    });

    return selectedCrops;
  }, [groupedByCategory]);

  // Get all unique categories for the filter menu
  const allCategories = useMemo(() => {
    const categories = new Set<string>();
    crops.forEach(crop => {
      if (crop.category) categories.add(crop.category);
    });
    return Array.from(categories).sort();
  }, [crops]);

  // --- Internal Navigation/State Update Functions (Unchanged) ---
  const goToList = useCallback(() => {
    setViewState('list');
    setSelectedCrop(null);
    setSelectedCategory(null);
  }, []);

  const goToCategory = useCallback((category: string, items: Crop[]) => {
    setViewState('category');
    setSelectedCategory({ category, items });
    setSelectedCrop(null);
  }, []);

  const goToDetail = useCallback((item: Crop) => {
    setViewState('detail');
    setSelectedCrop(item);
    setSelectedCategory(null);
  }, []);


  // ── Filter Panel ───────────────────────────────────────────────────────────
  const renderFilterMenu = () => {
    const handleFilterChange = (key: keyof Filters, value: any) => {
      setActiveFilters(prev => ({ ...prev, [key]: prev[key] === value ? null : value }));
    };
    const isCategoryActive = (cat: string) => activeFilters.category === cat;
    const isRareActive = activeFilters.isRare === true;
    const isCommonActive = activeFilters.isRare === false;
    return (
      <View style={styles.filterPanel}>
        <View style={styles.filterPanelHandle} />
        <Text style={styles.filterPanelTitle}>Filter</Text>
        <Text style={styles.filterGroupLabel}>Rarity</Text>
        <View style={styles.filterRow}>
          <TouchableOpacity style={[styles.filterPill, isRareActive && styles.filterPillOn]}
            onPress={() => handleFilterChange('isRare', true)}>
            <Text style={[styles.filterPillText, isRareActive && styles.filterPillTextOn]}>💎 Rare</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.filterPill, isCommonActive && styles.filterPillOn]}
            onPress={() => handleFilterChange('isRare', false)}>
            <Text style={[styles.filterPillText, isCommonActive && styles.filterPillTextOn]}>🌿 Common</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.filterGroupLabel}>Category</Text>
        <View style={styles.filterRow}>
          {allCategories.map(cat => (
            <TouchableOpacity key={cat} style={[styles.filterPill, isCategoryActive(cat) && styles.filterPillOn]}
              onPress={() => handleFilterChange('category', cat)}>
              <Text style={[styles.filterPillText, isCategoryActive(cat) && styles.filterPillTextOn]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity style={styles.filterDoneBtn} onPress={() => setIsFilterMenuVisible(false)}>
          <Text style={styles.filterDoneText}>Done</Text>
        </TouchableOpacity>
      </View>
    );
  };

  // ── Spotlight Card (Next-Level Immersive Knowledge Card) ─────────
  const renderSpotlightCard: ListRenderItem<TopItem> = ({ item }) => {
    const crop = item.item;
    if (!crop) return null;
    const imgUri = crop.resolvedImageUrl || 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600';
    return (
      <TouchableOpacity
        style={styles.spotlightCard}
        activeOpacity={0.93}
        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); goToDetail(crop); }}
      >
        <Image source={{ uri: imgUri }} style={styles.spotlightImg} resizeMode="cover" />
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.85)']}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.spotlightContent}>
          <View style={styles.spotlightRow}>
            <View style={styles.spotlightBadge}>
              <Text style={styles.spotlightBadgeText}>🔬 RESEARCH</Text>
            </View>
            <Text style={styles.spotlightCat}>{item.category}</Text>
          </View>

          <Text style={styles.spotlightTitle} numberOfLines={1}>{crop.name}</Text>
          <Text style={styles.spotlightScientific} numberOfLines={1}>{crop.scientificName || 'Scientific Species Overview'}</Text>

          <View style={styles.spotlightFooter}>
            <Text style={styles.spotlightCTA}>Read Full Research Guide</Text>
            <View style={styles.spotlightActionBtn}>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // ── Small Product Card (Blinkit/Zepto style) ─────────────────────────────
  const renderSmallCard: ListRenderItem<Crop> = ({ item }) => {
    const imgUri = item.resolvedImageUrl || item.imageUrl
      || `https://image.pollinations.ai/prompt/${encodeURIComponent('fresh ' + item.name + ' plant')}?nologo=true`;
    return (
      <TouchableOpacity style={styles.productCard} activeOpacity={0.88}
        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); goToDetail(item); }}
      >
        <View style={styles.productImgBox}>
          <Image source={{ uri: imgUri }} style={styles.productImg} resizeMode="cover" />
          {item.isRare && <View style={styles.rareTag}><Text style={styles.rareTagText}>Rare</Text></View>}
        </View>
        <View style={styles.productBody}>
          <View>
            <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
            <Text style={styles.productCat} numberOfLines={1}>{item.category} Guide</Text>
          </View>
          <View style={styles.productFooter}>
            <View style={styles.actionBtnSmall}>
              <Ionicons name="arrow-forward" size={14} color="#fff" />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // ── MAIN LIST VIEW — Professional from-scratch redesign ──────────────────
  const renderList = () => (
    <View style={{ flex: 1, backgroundColor: '#F7FAF7' }}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" translucent={false} />

      {/* ═══ FIXED WHITE HEADER ═══ */}
      <View style={styles.header}>
        <View>
          <View style={styles.locationRow}>
            <Ionicons name="location-sharp" size={13} color="#3BB143" />
            <Text style={styles.locationText}>India • Farm Direct</Text>
            <Ionicons name="chevron-down" size={11} color="#999" style={{ marginLeft: 2 }} />
          </View>
          <Text style={styles.brandName}>GreenSphere 🌿</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.hdrBtn} onPress={() => router.push('/profile')}>
            <Ionicons name="person-outline" size={22} color="#1C1C1C" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.hdrBtn, { marginLeft: 10 }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/cart');
            }}
          >
            <Ionicons name="cart-outline" size={22} color="#1C1C1C" />
            <CartCountBadge />
          </TouchableOpacity>
        </View>
      </View>

      {/* ═══ SCROLLABLE BODY ═══ */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 110 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3BB143" />}
        showsVerticalScrollIndicator={false}
      >
        {/* SEARCH ROW */}
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={18} color="#BDBDBD" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Identify crops, herbs, or scientific names..."
              placeholderTextColor="#C0C0C0"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color="#BDBDBD" />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            style={[styles.filterFab, (activeFilters.category || activeFilters.isRare !== null) && styles.filterFabOn]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setIsFilterMenuVisible(!isFilterMenuVisible); }}
          >
            <Ionicons name="options-outline" size={20} color={(activeFilters.category || activeFilters.isRare !== null) ? '#fff' : '#3BB143'} />
          </TouchableOpacity>
        </View>

        {/* FILTER PANEL */}
        {isFilterMenuVisible && renderFilterMenu()}

        {/* ── MODERN CATEGORY BAR (Professional Circular Style) ── */}
        <View style={styles.catBarWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catScrollContent}
          >
            {STORY_CATEGORIES.map((cat) => {
              const active = activeFilters.category === cat.id || (cat.id === 'All' && !activeFilters.category);
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.catItem}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setActiveFilters(p => ({ ...p, category: cat.id === 'All' ? null : cat.id }));
                  }}
                  activeOpacity={0.7}
                >
                  {active ? (
                    <LinearGradient
                      colors={['#3BB143', '#2E8B57']}
                      style={styles.catIconBoxActive}
                    >
                      <Text style={styles.catEmojiActive}>{cat.emoji}</Text>
                    </LinearGradient>
                  ) : (
                    <View style={styles.catIconBox}>
                      <Text style={styles.catEmoji}>{cat.emoji}</Text>
                    </View>
                  )}
                  <Text style={[styles.catName, active && styles.catNameActive]} numberOfLines={1}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* SEARCH COUNT */}
        {(searchQuery || activeFilters.category || activeFilters.isRare !== null) && (
          <Text style={styles.resultCount}>
            <Text style={{ color: '#3BB143', fontWeight: '800' }}>
              {groupedByCategory.reduce((s, g) => s + g.items.length, 0)}
            </Text>{' '}crops found
          </Text>
        )}

        {/* ── UNIFIED KNOWLEDGE SPOTLIGHT ── */}
        {!searchQuery && !activeFilters.category && topPerCategory.length > 0 && (
          <View style={styles.unifiedSpotlightSection}>
            <View style={styles.sectionHead}>
              <View>
                <Text style={styles.sectionTitle}>🔬 Knowledge Hub</Text>
                <Text style={styles.sectionSub}>Expert research & crop science</Text>
              </View>
            </View>

            <FlatList
              data={topPerCategory}
              keyExtractor={(i) => `spotlight-${i.item?.id ?? i.category}`}
              horizontal
              pagingEnabled
              snapToAlignment="center"
              decelerationRate="fast"
              snapToInterval={width * 0.85 + 16}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.spotlightScroll}
              renderItem={renderSpotlightCard}
            />
          </View>
        )}

        {/* ╔══════════════════════════╗ */}
        {/* ║  PER-CATEGORY ROWS       ║ */}
        {/* ╚══════════════════════════╝ */}
        {groupedByCategory.map(({ category, items, shuffledPreview }: any) => (
          <View key={category} style={styles.section}>
            <View style={styles.sectionHead}>
              <View>
                <Text style={styles.sectionTitle}>{category}</Text>
                <Text style={styles.sectionSub}>{items.length} varieties available</Text>
              </View>
              <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); goToCategory(category, items); }}>
                <Text style={styles.seeAll}>See All</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={shuffledPreview}
              keyExtractor={(i: any) => `row-${i.id}`}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 8 }}
              ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
              renderItem={renderSmallCard}
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );

  // ── Detail View (Immersive Hero Transition) ──────────────────────────────────
  const renderDetail = () => {
    if (!selectedCrop) return null;
    return (
      <View style={{ flex: 1, backgroundColor: '#fff' }}>
        <View style={styles.immersiveHeader}>
          <TouchableOpacity onPress={goToList} style={styles.immersiveBack}>
            <Ionicons name="chevron-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <View style={{ flexDirection: 'row' }}>
            <TouchableOpacity style={styles.immersiveHdrBtn}>
              <Ionicons name="share-outline" size={22} color="#FFF" />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.immersiveHdrBtn, { marginLeft: 12 }]}>
              <Ionicons name="bookmark-outline" size={22} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>
        <CropDetailContent
          crop={selectedCrop as any}
          onSchemeSelect={(scheme: any) => { setSelectedScheme(scheme); setViewState('scheme'); }}
        />
      </View>
    );
  };

  // ── Category Grid View (Myntra/Amazon 2-col) ──────────────────────────────
  const renderCategory = () => {
    if (!selectedCategory) return null;
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <StatusBar barStyle="dark-content" />

        {/* PREMIUM CATEGORY HEADER */}
        <View style={styles.backBar}>
          <TouchableOpacity
            onPress={goToList}
            style={styles.backBtn}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={24} color="#1C1C1C" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.backBarTitle}>{selectedCategory.category}</Text>
            <View style={styles.catCountBadge}>
              <Text style={styles.catCountText}>{selectedCategory.items.length} RESEARCH GUIDES</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.hdrBtn}>
            <Ionicons name="search" size={20} color="#1C1C1C" />
          </TouchableOpacity>
        </View>

        <FlatList
          data={selectedCategory.items}
          keyExtractor={(i) => String(i.id)}
          numColumns={2}
          contentContainerStyle={styles.gridContent}
          columnWrapperStyle={{ gap: 16 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.gridCard}
              onPress={() => goToDetail(item)}
              activeOpacity={0.9}
            >
              <View style={styles.gridCardImgBox}>
                <Image
                  source={{ uri: item.resolvedImageUrl || item.imageUrl || 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=300' }}
                  style={styles.gridCardImg}
                  resizeMode="cover"
                />
                {item.isRare && (
                  <LinearGradient
                    colors={['#7B2FBE', '#5B21B6']}
                    style={styles.gridRareBadge}
                  >
                    <Text style={styles.gridRareText}>RARE</Text>
                  </LinearGradient>
                )}
              </View>

              <View style={styles.gridCardBody}>
                <Text style={styles.gridCardCat} numberOfLines={1}>{item.category}</Text>
                <Text style={styles.gridCardName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.gridCardScientific} numberOfLines={1}>
                  {item.scientificName || 'Scientific Species'}
                </Text>

                <View style={styles.gridCardFooter}>
                  <Text style={styles.gridReadText}>Read Guide</Text>
                  <View style={styles.actionBtnSmall}>
                    <Ionicons name="arrow-forward" size={12} color="#fff" />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      </View>
    );
  };

  // --- Main Render ---
  if (loading) return (
    <View style={styles.safe}>
      <View style={styles.center}><ActivityIndicator size="large" color="#3BB143" /></View>
    </View>
  );

  if (error) return (
    <View style={styles.safe}>
      <View style={{ padding: 24 }}><Text style={{ color: 'red' }}>Error: {error}</Text></View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      {viewState === 'list' && renderList()}
      {viewState === 'detail' && renderDetail()}
      {viewState === 'category' && renderCategory()}
    </SafeAreaView>
  );
}

// ============================================================================
// STYLESHEET — Professional Design System (Blinkit / Zepto / Myntra inspired)
// ============================================================================
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // ── Header ─────────────────────────────────────────────────────────────────
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  locationRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
  locationText: { fontSize: 12, color: '#666', fontWeight: '500', marginLeft: 3, marginRight: 2 },
  brandName: { fontSize: 22, fontWeight: '900', color: '#1C1C1C', letterSpacing: -0.5 },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  hdrBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#F5F5F5', justifyContent: 'center', alignItems: 'center',
  },
  notifDot: {
    position: 'absolute', top: 0, right: 0,
    backgroundColor: '#FF3B30', minWidth: 16, height: 16, borderRadius: 8,
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 2,
    borderWidth: 1.5, borderColor: '#fff'
  },

  // ── Search ─────────────────────────────────────────────────────────────────
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4,
  },
  searchBox: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F5F5F5', borderRadius: 14,
    paddingHorizontal: 14, height: 48,
  },
  searchInput: { flex: 1, fontSize: 15, color: '#1C1C1C', fontWeight: '500' },
  filterFab: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: '#E8F5E9', marginLeft: 10,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1.5, borderColor: '#C8E6C9',
  },
  filterFabOn: { backgroundColor: '#3BB143', borderColor: '#2E7D32' },

  // ── Filter Panel ───────────────────────────────────────────────────────────
  filterPanel: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 8,
    borderRadius: 16, padding: 18,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08, shadowRadius: 12, elevation: 5,
    borderWidth: 1, borderColor: '#F0F0F0',
  },
  filterPanelHandle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: '#E0E0E0', alignSelf: 'center', marginBottom: 14,
  },
  filterPanelTitle: { fontSize: 17, fontWeight: '800', color: '#1C1C1C', marginBottom: 12 },
  filterGroupLabel: { fontSize: 13, fontWeight: '700', color: '#888', marginBottom: 8, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  filterPill: {
    paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20,
    backgroundColor: '#F5F5F5', borderWidth: 1.5, borderColor: '#EEEEEE',
  },
  filterPillOn: { backgroundColor: '#3BB143', borderColor: '#2E7D32' },
  filterPillText: { fontSize: 13, fontWeight: '600', color: '#555' },
  filterPillTextOn: { color: '#fff' },
  filterDoneBtn: {
    marginTop: 8, height: 46, backgroundColor: '#3BB143',
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
  },
  filterDoneText: { fontSize: 15, fontWeight: '800', color: '#fff' },

  // ── Result Count ───────────────────────────────────────────────────────────
  resultCount: {
    paddingHorizontal: 20, marginTop: 12, marginBottom: 4,
    fontSize: 13, color: '#888', fontWeight: '500',
  },

  // ── Immersive Knowledge Spotlight ──────────────────────────────────────────
  unifiedSpotlightSection: { marginTop: 24, paddingVertical: 10 },
  spotlightScroll: { paddingHorizontal: 16, paddingBottom: 15 },
  spotlightCard: {
    width: width * 0.85,
    height: 240,
    backgroundColor: '#000',
    borderRadius: 28,
    marginRight: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 12,
  },
  spotlightImg: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.85,
  },
  spotlightContent: {
    position: 'absolute',
    bottom: 0,
    left: 0, right: 0,
    padding: 24,
  },
  spotlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  spotlightBadge: {
    backgroundColor: '#3BB143',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 10,
  },
  spotlightBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 1,
  },
  spotlightCat: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  spotlightTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -0.6,
  },
  spotlightScientific: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '500',
    fontStyle: 'italic',
    marginTop: 2,
  },
  spotlightFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
  },
  spotlightCTA: {
    fontSize: 14,
    fontWeight: '800',
    color: '#3BB143',
    marginRight: 10,
  },
  spotlightActionBtn: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: '#3BB143',
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#3BB143', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 6, elevation: 4,
  },

  // ── Section ────────────────────────────────────────────────────────────────
  section: { marginTop: 24 },
  sectionHead: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'flex-start', paddingHorizontal: 20, marginBottom: 14,
  },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: '#1C1C1C', letterSpacing: -0.2 },
  sectionSub: { fontSize: 12, color: '#AAAAAA', fontWeight: '500', marginTop: 2 },
  seeAll: { fontSize: 13, color: '#3BB143', fontWeight: '800', marginTop: 2 },

  // ── Product Card (small, in-row) ──────────────────────────────────────────
  productCard: {
    width: 140, height: 210, backgroundColor: '#fff', borderRadius: 16,
    overflow: 'hidden', shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05,
    shadowRadius: 8, elevation: 3,
  },
  productImgBox: { width: '100%', height: 100, backgroundColor: '#F8F8F8', position: 'relative' },
  productImg: { width: '100%', height: '100%' },
  rareTag: {
    position: 'absolute', top: 8, right: 8,
    backgroundColor: '#7B2FBE', paddingHorizontal: 7,
    paddingVertical: 3, borderRadius: 6,
  },
  rareTagText: { fontSize: 8, fontWeight: '900', color: '#fff' },
  productBody: { padding: 12, flex: 1, justifyContent: 'space-between' },
  productName: { fontSize: 13, fontWeight: '800', color: '#1C1C1C', lineHeight: 18 },
  productCat: { fontSize: 11, color: '#AAAAAA', fontWeight: '600', marginTop: 2 },
  productFooter: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  actionBtnSmall: {
    width: 32, height: 32, borderRadius: 8, backgroundColor: '#3BB143',
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#3BB143', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25, shadowRadius: 4, elevation: 3,
  },

  // ── Back Bar ───────────────────────────────────────────────────────────────
  backBar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#F5F5F5', justifyContent: 'center',
    alignItems: 'center', marginRight: 12,
  },
  backBarTitle: { flex: 1, fontSize: 18, fontWeight: '900', color: '#1C1C1C', letterSpacing: -0.4 },
  catCountBadge: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 2,
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  catCountText: { fontSize: 9, fontWeight: '800', color: '#166534', letterSpacing: 0.5 },

  // ── Premium Category Grid ──────────────────────────────────────────────────
  gridContent: { padding: 16, paddingBottom: 60 },
  gridCard: {
    flex: 1,
    height: 300,
    backgroundColor: '#fff',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 5,
    marginBottom: 8,
  },
  gridCardImgBox: { width: '100%', height: 165, backgroundColor: '#F8F8F8', position: 'relative' },
  gridCardImg: { width: '100%', height: '100%' },
  gridRareBadge: {
    position: 'absolute',
    top: 10, right: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  gridRareText: { fontSize: 8, fontWeight: '900', color: '#fff', letterSpacing: 0.5 },
  gridCardBody: { padding: 14, flex: 1, justifyContent: 'space-between' },
  gridCardCat: { fontSize: 10, color: '#3BB143', fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 },
  gridCardName: { fontSize: 16, fontWeight: '900', color: '#1C1C1C', lineHeight: 20 },
  gridCardScientific: { fontSize: 12, color: '#666', fontWeight: '500', fontStyle: 'italic', marginTop: 1 },
  gridCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F5',
  },
  gridReadText: { fontSize: 12, fontWeight: '800', color: '#3BB143' },

  // ── Category Bar ───────────────────────────────────────────────────────────
  catBarWrapper: { marginTop: 12, paddingVertical: 4 },
  catScrollContent: { paddingHorizontal: 16, paddingBottom: 4 },
  catItem: { alignItems: 'center', marginRight: 16, width: 68 },
  catIconBox: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: '#F0F2F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 3,
  },
  catIconBoxActive: {
    width: 62,
    height: 62,
    borderRadius: 31,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    shadowColor: '#3BB143',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  catEmoji: {
    fontSize: 24,
    opacity: 0.9,
  },
  catEmojiActive: {
    opacity: 1,
    transform: [{ scale: 1.1 }],
  },
  catName: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#666',
    textAlign: 'center',
    letterSpacing: -0.1,
  },
  catNameActive: {
    color: '#1A5C32',
    fontWeight: '800',
  },
  activeDot: {
    display: 'none', // Removed in favor of gradient ring
  },
  categoryList: {},
  categoryItemWrapper: {},
  backHeader: {},
  backButton: {},
  backText: {},
  // Immersive Header
  immersiveHeader: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 12,
  },
  immersiveBack: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 8, elevation: 12,
  },
  immersiveHdrBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 8, elevation: 12,
  },
});
