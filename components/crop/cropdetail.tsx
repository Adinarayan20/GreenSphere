import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform
} from 'react-native';
import { db } from '../../lib/firebase';

const { width } = Dimensions.get('window');

type Scheme = {
  id: string;
  name: string;
  ministry: string;
  summary: string;
  benefit: string;
  tags: string[];
};

type Crop = {
  id: number;
  name: string;
  scientificName: string;
  isRare: boolean;
  color?: string;
  season: string;
  category: string;
  subCategory: string;
  origin: string;
  growingEnvironmentType?: string;
  soilTypeAndMedium?: string;
  growingConditionsDetail: {
    soil?: string;
    temperatureGrowth_C?: string;
    sunlight_hours?: string;
    waterNeeded_L_per_week_per_plant?: string;
    growingMedium?: string;
    spacingDepth_cm?: string;
    weatherClimate?: string;
    fertilization?: string;
    timeToHarvest?: string;
    expectedGrowthPerAcre_kg?: string;
    commonVarieties?: string[];
  };
  nutritionalValue_per_100g: {
    calories_kcal?: number;
    protein_g?: number;
    carbs_g?: number;
    fiber_g?: number;
    iron_mg?: number;
    [key: string]: any;
  };
  healthBenefits: string;
  suitability?: string;
  resolvedImageUrl?: string | null;
  price_INR_per_kg_avg: string | number;
  shelfLife_days: string | number;
  storageRequirements: string;
  commonVarieties?: string[];
};

// ... (Ministy constants remain same)
const AGRICULTURE_MINISTRIES = [
  'Ministry of Agriculture & Farmers Welfare',
  'Ministry of Agriculture and Farmers Welfare',
  'Ministry of Agriculture',
  'Ministry of Fisheries, Animal Husbandry & Dairying',
  'Ministry of Commerce and Industry',
];
const CATEGORY_TAG_MAP: Record<string, string[]> = {
  'fruit': ['Horticulture', 'Fruit'],
  'vegetable': ['Horticulture', 'Vegetable'],
  'spice': ['Horticulture', 'Spice'],
  'herb': ['Horticulture', 'Herb'],
  'cereals': ['Cereals', 'Food Security'],
  'pulses': ['Pulses', 'Food Security'],
  'oilseeds': ['Oilseeds'],
  'millet': ['Cereals', 'Millet'],
  'cereal': ['Cereals', 'Food Security'],
};

export default function CropDetailContent({ crop, onSchemeSelect }: { crop: Crop; onSchemeSelect?: (s: Scheme) => void }) {
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [loadingSchemes, setLoadingSchemes] = useState(true);

  useEffect(() => {
    const fetchSchemes = async () => {
      try {
        setLoadingSchemes(true);
        const snapshot = await getDocs(query(collection(db, 'schemes'), limit(20)));
        const all = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Scheme));
        const categoryLower = crop?.category?.toLowerCase() || '';
        const relevantTags = CATEGORY_TAG_MAP[categoryLower] || [];
        
        const filtered = all.filter(s => {
          const tags = s.tags || [];
          return tags.some(t => relevantTags.some(rt => t.toLowerCase().includes(rt.toLowerCase())));
        });
        setSchemes(filtered.slice(0, 3));
      } catch (e) { console.error(e); } finally { setLoadingSchemes(false); }
    };
    if (crop) fetchSchemes();
  }, [crop]);

  if (!crop) return null;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* ═══ TOP IMMERSIVE HERO ═══ */}
      <View style={styles.heroBox}>
        <Image 
          source={{ uri: crop.resolvedImageUrl || 'https://images.unsplash.com/photo-1536631890001-38e9acc15783?w=800' }} 
          style={styles.heroImg} 
        />
        <LinearGradient 
          colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.4)', '#FFFFFF']}
          locations={[0, 0.4, 0.95]}
          style={styles.heroGradient}
        />
        
        <View style={styles.heroContent}>
          <View style={styles.heroBadgeRow}>
            <View style={[styles.typeBadge, { backgroundColor: '#3BB143' }]}>
              <Text style={styles.typeBadgeText}>{crop.category}</Text>
            </View>
            {crop.isRare && (
              <View style={[styles.typeBadge, { backgroundColor: '#7B2FBE', marginLeft: 8 }]}>
                <Text style={styles.typeBadgeText}>RARE</Text>
              </View>
            )}
          </View>
          <Text style={styles.mainTitle}>{crop.name}</Text>
          <Text style={styles.speciesName}>{crop.scientificName}</Text>
        </View>
      </View>

      <View style={styles.body}>
        {/* ═══ 1. VITAL INFOGRAPHIC METER ═══ */}
        <View style={styles.vitalContainer}>
          <VitalItem icon="water" label="Water Needs" value={crop.growingConditionsDetail.waterNeeded_L_per_week_per_plant?.split('(')[0] || 'Varies'} sub="Season Avg" />
          <VitalSeparator />
          <VitalItem icon="sunny" label="Sunlight" value={crop.growingConditionsDetail.sunlight_hours || 'Full sun'} sub="Daily Goal" />
          <VitalSeparator />
          <VitalItem icon="time" label="Harvest" value={crop.growingConditionsDetail.timeToHarvest || '90 Days'} sub="Growth Cycle" />
        </View>

        {/* ═══ 2. SCIENTIFIC DOSSIER ═══ */}
        <SectionHeader title="Scientific Dossier" subtitle="Genetic and environmental baseline" icon="flask" />
        <View style={styles.dossierCard}>
          <DossierRow label="Primary Origin" value={crop.origin} />
          <DossierRow label="Environment" value={crop.growingEnvironmentType || 'Open Field'} />
          <DossierRow label="Color Profile" value={crop.color || 'Natural'} />
          <DossierRow label="Sub-Classification" value={crop.subCategory} border={false} />
        </View>

        <View style={styles.soilCard}>
          <View style={styles.soilIconBox}>
             <Ionicons name="layers" size={24} color="#5D4037" />
          </View>
          <View style={styles.soilTextContent}>
            <Text style={styles.soilLabel}>Soil Strategy</Text>
            <Text style={styles.soilValue}>{crop.soilTypeAndMedium || crop.growingConditionsDetail.soil}</Text>
          </View>
        </View>

        {/* ═══ 3. CULTIVATION MATRIX ═══ */}
        <SectionHeader title="Cultivation Matrix" subtitle="Precision farming parameters" icon="leaf" />
        <View style={styles.matrixGrid}>
          <MatrixItem label="Growth Temp" value={crop.growingConditionsDetail.temperatureGrowth_C || '22-30°C'} icon="thermometer-outline" />
          <MatrixItem label="Acre Yield" value={crop.growingConditionsDetail.expectedGrowthPerAcre_kg || '3,000kg'} icon="bar-chart-outline" />
          <MatrixItem label="Spacing" value={crop.growingConditionsDetail.spacingDepth_cm || '15x15cm'} icon="resize-outline" />
          <MatrixItem label="Climate" value={crop.growingConditionsDetail.weatherClimate || 'Tropical'} icon="cloud-outline" />
        </View>

        {/* ═══ 4. NUTRITION & HEALTH ═══ */}
        <SectionHeader title="Biological Impact" subtitle="Health and medicinal benefits" icon="heart" />
        <View style={styles.healthCard}>
           <Text style={styles.healthText}>{crop.healthBenefits}</Text>
        </View>

        <SectionHeader title="Nutritional Integrity" subtitle="Values per 100g serving" icon="stats-chart" />
        <View style={styles.nutritionBox}>
          <View style={styles.macroRow}>
            <MacroCircle label="Energy" value={`${crop.nutritionalValue_per_100g.calories_kcal}`} unit="kcal" color="#FB923C" />
            <MacroCircle label="Protein" value={`${crop.nutritionalValue_per_100g.protein_g}`} unit="g" color="#3BB143" />
            <MacroCircle label="Carbs" value={`${crop.nutritionalValue_per_100g.carbs_g}`} unit="g" color="#3B82F6" />
          </View>
          <View style={styles.nutritionList}>
            <NutriRow label="Fiber Content" value={crop.nutritionalValue_per_100g.fiber_g ? `${crop.nutritionalValue_per_100g.fiber_g}g` : 'N/A'} />
            <NutriRow label="Iron Content" value={crop.nutritionalValue_per_100g.iron_mg ? `${crop.nutritionalValue_per_100g.iron_mg}mg` : 'N/A'} border={false} />
          </View>
        </View>

        {/* ═══ 5. VARIETIES & ECONOMICS ═══ */}
        <SectionHeader title="Market Intelligence" subtitle="Commercial and variety data" icon="cash" />
        <View style={styles.marketCard}>
          <View style={styles.priceRow}>
            <View>
              <Text style={styles.marketLabel}>Avg Market Price</Text>
              <Text style={styles.marketPrice}>₹{crop.price_INR_per_kg_avg}</Text>
            </View>
            <View style={styles.priceBadge}>
               <Text style={styles.priceBadgeText}>Live Estimates</Text>
            </View>
          </View>
          <View style={styles.marketFooter}>
            <MarketSmallStat label="SHELF LIFE" value={`${crop.shelfLife_days} Days`} />
            <MarketSmallStat label="STORAGE" value={crop.storageRequirements?.split(';')[0]} />
          </View>
        </View>

        {/* VARIETY CHIPS */}
        <View style={styles.varietyContainer}>
          <Text style={styles.varietyTitle}>Dominant Strains</Text>
          <View style={styles.chipRow}>
            {(crop.commonVarieties || crop.growingConditionsDetail.commonVarieties || []).map((v, i) => (
              <View key={i} style={styles.varietyChip}>
                <Ionicons name="flask" size={10} color="#3BB143" style={{ marginRight: 4 }} />
                <Text style={styles.varietyChipText}>{v}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ═══ 6. RESEARCH SUPPORT ═══ */}
        <View style={styles.schemeSection}>
          <SectionHeader title="Research Support" subtitle="Government initiatives for farmers" icon="ribbon" />
          {loadingSchemes ? (
            <ActivityIndicator color="#3BB143" />
          ) : schemes.map(s => (
            <TouchableOpacity key={s.id} style={styles.schemeCard} onPress={() => onSchemeSelect?.(s)}>
              <View style={styles.schemeIconFill}>
                <Ionicons name="document-text" size={20} color="#3BB143" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.schemeName}>{s.name}</Text>
                <Text style={styles.schemeSub}>{s.ministry}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#CCC" />
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ height: 120 }} />
      </View>
    </ScrollView>
  );
}

// ── Atomic Components ──────────────────────────────────────────────────────

const SectionHeader = ({ title, subtitle, icon }: any) => (
  <View style={styles.sectionHeader}>
    <View style={styles.sectionIconRing}>
      <Ionicons name={icon} size={16} color="#3BB143" />
    </View>
    <View>
      <Text style={styles.sectionHeaderText}>{title}</Text>
      <Text style={styles.sectionHeaderSub}>{subtitle}</Text>
    </View>
  </View>
);

const VitalItem = ({ icon, label, value, sub }: any) => (
  <View style={styles.vitalItem}>
    <Ionicons name={icon} size={20} color="#3BB143" />
    <Text style={styles.vitalValue} adjustsFontSizeToFit>{value}</Text>
    <Text style={styles.vitalLabel}>{label}</Text>
    <Text style={styles.vitalSub}>{sub}</Text>
  </View>
);

const VitalSeparator = () => <View style={styles.vitalSep} />;

const DossierRow = ({ label, value, border = true }: any) => (
  <View style={[styles.dossierRow, border && styles.dossierBorder]}>
    <Text style={styles.dossierLabel}>{label}</Text>
    <Text style={styles.dossierValue}>{value}</Text>
  </View>
);

const MatrixItem = ({ label, value, icon }: any) => (
  <View style={styles.matrixItem}>
    <View style={styles.matrixIconBox}>
      <Ionicons name={icon} size={18} color="#666" />
    </View>
    <Text style={styles.matrixLabel}>{label}</Text>
    <Text style={styles.matrixValue}>{value}</Text>
  </View>
);

const MacroCircle = ({ label, value, unit, color }: any) => (
  <View style={styles.macroCircleContainer}>
    <View style={[styles.macroCircle, { borderColor: color }]}>
       <Text style={styles.macroVal}>{value}</Text>
       <Text style={styles.macroUnit}>{unit}</Text>
    </View>
    <Text style={styles.macroLabel}>{label}</Text>
  </View>
);

const NutriRow = ({ label, value, border = true }: any) => (
  <View style={[styles.nutriRow, border && { borderBottomWidth: 1, borderBottomColor: '#F0F0F0' }]}>
    <Text style={styles.nutriLabel}>{label}</Text>
    <Text style={styles.nutriValue}>{value}</Text>
  </View>
);

const MarketSmallStat = ({ label, value }: any) => (
  <View style={styles.marketSmallStat}>
    <Text style={styles.marketSmallLabel}>{label}</Text>
    <Text style={styles.marketSmallVal}>{value}</Text>
  </View>
);

// ── PREMIER DESIGN STYLES ────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  
  // Hero
  heroBox: { width: '100%', height: 420 },
  heroImg: { width: '100%', height: '100%' },
  heroGradient: { ...StyleSheet.absoluteFillObject },
  heroContent: {
    position: 'absolute',
    bottom: 24, left: 24, right: 24,
  },
  heroBadgeRow: { flexDirection: 'row', marginBottom: 8 },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  typeBadgeText: { color: '#FFF', fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  mainTitle: { fontSize: 40, fontWeight: '900', color: '#1C1C1C', letterSpacing: -1 },
  speciesName: { fontSize: 18, color: '#666', fontStyle: 'italic', fontWeight: '500', marginTop: -2 },

  body: { paddingHorizontal: 20, marginTop: -10 },

  // Infographics
  vitalContainer: {
    flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 24,
    padding: 20, marginTop: -40, marginBottom: 32,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 20, elevation: 12,
  },
  vitalItem: { flex: 1, alignItems: 'center' },
  vitalValue: { fontSize: 13, fontWeight: '900', color: '#1C1C1C', marginTop: 6 },
  vitalLabel: { fontSize: 10, fontWeight: '700', color: '#3BB143', textTransform: 'uppercase', marginTop: 2 },
  vitalSub: { fontSize: 8, color: '#999', marginTop: 1 },
  vitalSep: { width: 1, height: '60%', backgroundColor: '#F0F0F0', alignSelf: 'center' },

  // Section Headers
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, marginTop: 8 },
  sectionIconRing: { 
    width: 32, height: 32, borderRadius: 16, 
    borderWidth: 1, borderColor: '#3BB143', 
    justifyContent: 'center', alignItems: 'center', marginRight: 12 
  },
  sectionHeaderText: { fontSize: 18, fontWeight: '900', color: '#1C1C1C', letterSpacing: -0.3 },
  sectionHeaderSub: { fontSize: 12, color: '#888', fontWeight: '500' },

  // Dossier
  dossierCard: { backgroundColor: '#F9FAFB', borderRadius: 20, padding: 16, marginBottom: 12 },
  dossierRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, alignItems: 'flex-start' },
  dossierBorder: { borderBottomWidth: 1, borderBottomColor: '#EEE' },
  dossierLabel: { fontSize: 13, color: '#666', fontWeight: '600', marginRight: 12 },
  dossierValue: { fontSize: 13, color: '#1C1C1C', fontWeight: '800', flex: 1, textAlign: 'right' },

  healthCard: {
    backgroundColor: '#F0FDF4', borderRadius: 18, padding: 18,
    borderWidth: 1, borderColor: '#DCFCE7', marginBottom: 24
  },
  healthText: { fontSize: 15, color: '#166534', lineHeight: 22, fontWeight: '500' },

  soilCard: {
    flexDirection: 'row', backgroundColor: '#EFEBE9', borderRadius: 16,
    padding: 16, marginBottom: 24, alignItems: 'center'
  },
  soilIconBox: { 
    width: 44, height: 44, borderRadius: 12, 
    backgroundColor: '#D7CCC8', justifyContent: 'center', alignItems: 'center', marginRight: 14 
  },
  soilTextContent: { flex: 1 },
  soilLabel: { fontSize: 11, fontWeight: '800', color: '#5D4037', textTransform: 'uppercase' },
  soilValue: { fontSize: 13, color: '#4E342E', fontWeight: '600', marginTop: 1 },

  // Matrix
  matrixGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  matrixItem: { 
    width: (width - 52) / 2, backgroundColor: '#FFF', 
    borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#F0F0F0' 
  },
  matrixIconBox: { marginBottom: 8 },
  matrixLabel: { fontSize: 10, color: '#999', fontWeight: '700', textTransform: 'uppercase' },
  matrixValue: { fontSize: 12, color: '#1C1C1C', fontWeight: '800', marginTop: 2, flexWrap: 'wrap' },

  // Nutrition
  nutritionBox: { backgroundColor: '#FFF', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#F0F0F0', marginBottom: 24 },
  macroRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 24 },
  macroCircleContainer: { alignItems: 'center' },
  macroCircle: { 
    width: 60, height: 60, borderRadius: 30, 
    borderWidth: 3, justifyContent: 'center', alignItems: 'center' 
  },
  macroVal: { fontSize: 16, fontWeight: '900', color: '#1C1C1C' },
  macroUnit: { fontSize: 8, fontWeight: '700', color: '#666' },
  macroLabel: { fontSize: 10, fontWeight: '800', color: '#999', marginTop: 8, textTransform: 'uppercase' },
  
  nutritionList: { marginTop: 8 },
  nutriRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, alignItems: 'flex-start' },
  nutriLabel: { fontSize: 13, color: '#666', fontWeight: '600', marginRight: 12 },
  nutriValue: { fontSize: 13, color: '#1C1C1C', fontWeight: '800', flex: 1, textAlign: 'right' },

  // Market
  marketCard: {
    backgroundColor: '#1C1C1C', borderRadius: 24, padding: 24, marginBottom: 16
  },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  marketLabel: { fontSize: 12, color: '#999', fontWeight: '700', textTransform: 'uppercase' },
  marketPrice: { fontSize: 26, color: '#FFF', fontWeight: '900', marginTop: 4 },
  priceBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: '#3BB143' },
  priceBadgeText: { fontSize: 9, fontWeight: '900', color: '#FFF', textTransform: 'uppercase' },
  
  marketFooter: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#333', paddingTop: 16 },
  marketSmallStat: { flex: 1 },
  marketSmallLabel: { fontSize: 9, color: '#666', fontWeight: '800', textTransform: 'uppercase' },
  marketSmallVal: { fontSize: 12, color: '#BBB', fontWeight: '700', marginTop: 2 },

  // Varieties
  varietyContainer: { marginBottom: 32 },
  varietyTitle: { fontSize: 14, fontWeight: '900', color: '#1C1C1C', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  varietyChip: { 
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, 
    paddingVertical: 8, borderRadius: 12, backgroundColor: '#F0FDF4', 
    borderWidth: 1, borderColor: '#DCFCE7' 
  },
  varietyChipText: { fontSize: 12, fontWeight: '800', color: '#166534' },

  // Schemes
  schemeSection: { marginTop: 8 },
  schemeCard: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', 
    borderRadius: 16, padding: 14, marginBottom: 10, 
    borderWidth: 1, borderColor: '#F0F0F0' 
  },
  schemeIconFill: { 
    width: 40, height: 40, borderRadius: 10, 
    backgroundColor: '#F0FDF4', justifyContent: 'center', 
    alignItems: 'center', marginRight: 14 
  },
  schemeName: { fontSize: 14, fontWeight: '800', color: '#1C1C1C' },
  schemeSub: { fontSize: 11, color: '#888', fontWeight: '500', marginTop: 2 },
});
