import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Dimensions,
  Image,
  Linking,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const { width } = Dimensions.get("window");

/* ================= DATA TYPE ================= */

export interface SchemeBase {
  name: string;
  ministry?: string;
  summary: string;
  eligibility?: string;
  benefit?: string;
  application_process?: string;
  documents_required?: string[];
  tags?: string[];
  apply_url?: string;
  image_url?: string;
  imageUrl?: string;
}

interface SchemeDetailProps {
  scheme: SchemeBase;
  onBack: () => void;
}

/* ================= LOCAL IMAGE ================= */

// ⚠️ Adjust path ONLY if your folder structure is different
const LOCAL_IMAGE = require("../../assets/schemeicon.png");

/* ================= TAG COLORS ================= */

const TAG_COLORS = [
  { bg: "#DBEAFE", text: "#1E40AF" },
  { bg: "#DCFCE7", text: "#166534" },
  { bg: "#FEF3C7", text: "#92400E" },
  { bg: "#FCE7F3", text: "#9D174D" },
  { bg: "#EDE9FE", text: "#5B21B6" },
];

/* ================= COMPONENT ================= */

const SchemeDetail: React.FC<SchemeDetailProps> = ({ scheme, onBack }) => {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent />

      {/* FLOATING HEADER */}
      <View style={styles.floatingHeader}>
        <TouchableOpacity onPress={onBack} style={styles.hdrBtn}>
          <Ionicons name="chevron-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Scheme Details</Text>
        <View style={{ width: 42 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* IMAGE (LOCAL ONLY) */}
        <View style={styles.imageCard}>
          <Image source={LOCAL_IMAGE} style={styles.image} />
          <LinearGradient
            colors={['rgba(0,0,0,0.4)', 'transparent', 'rgba(0,0,0,0.6)']}
            style={StyleSheet.absoluteFillObject}
          />
        </View>

        {/* TITLE */}
        <Text style={styles.name}>{scheme.name}</Text>
        {scheme.ministry && (
          <Text style={styles.ministry}>{scheme.ministry}</Text>
        )}

        {/* MULTI-COLOR TAGS */}
        {scheme.tags?.length ? (
          <View style={styles.tagRow}>
            {scheme.tags.map((tag, index) => {
              const color = TAG_COLORS[index % TAG_COLORS.length];
              return (
                <View
                  key={index}
                  style={[styles.tag, { backgroundColor: color.bg }]}
                >
                  <Text style={[styles.tagText, { color: color.text }]}>
                    {tag}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : null}

        {/* CONTENT */}
        <InfoCard title="Overview" icon="information-circle" color="#2563EB">
          {scheme.summary}
        </InfoCard>

        {scheme.eligibility && (
          <InfoCard title="Eligibility" icon="checkmark-circle" color="#16A34A">
            {scheme.eligibility}
          </InfoCard>
        )}

        {scheme.benefit && (
          <InfoCard title="Benefits" icon="cash" color="#F59E0B">
            {scheme.benefit}
          </InfoCard>
        )}

        {scheme.application_process && (
          <InfoCard
            title="How to Apply"
            icon="document-text"
            color="#7C3AED"
          >
            {scheme.application_process}
          </InfoCard>
        )}

        {scheme.documents_required?.length ? (
          <InfoCard title="Documents Required" icon="folder" color="#DC2626">
            {scheme.documents_required.map((doc, index) => (
              <Text key={index} style={styles.listItem}>
                • {doc}
              </Text>
            ))}
          </InfoCard>
        ) : null}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* FLOATING APPLY BUTTON */}
      {scheme.apply_url && (
        <TouchableOpacity
          style={styles.floatingButton}
          onPress={() => Linking.openURL(scheme.apply_url!)}
          activeOpacity={0.9}
        >
          <Text style={styles.applyText}>Apply Now</Text>
          <Ionicons name="open-outline" size={18} color="#fff" />
        </TouchableOpacity>
      )}
    </View>
  );
};

export default SchemeDetail;

/* ================= INFO CARD ================= */

const InfoCard = ({
  title,
  icon,
  color,
  children,
}: {
  title: string;
  icon: any;
  color: string;
  children: React.ReactNode;
}) => (
  <View style={styles.card}>
    <View style={styles.cardHeader}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={styles.cardTitle}>{title}</Text>
    </View>
    {typeof children === "string" ? (
      <Text style={styles.cardText}>{children}</Text>
    ) : (
      children
    )}
  </View>
);

/* ================= STYLES (UNCHANGED) ================= */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F4F6" },

  floatingHeader: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingTop: Platform.OS === 'ios' ? 50 : 35,
    paddingBottom: 12,
  },
  hdrBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 8, elevation: 12,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#FFFFFF",
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },

  scroll: { padding: 16 },

  imageCard: {
    backgroundColor: "#ffffff",
    overflow: "hidden",
    height: 300,
    width: width,
    marginLeft: -16,
    marginTop: -16,
    marginBottom: 20,
  },
  image: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  name: {
    fontSize: 22,
    fontWeight: "800",
    color: "#111827",
  },
  ministry: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 4,
    marginBottom: 8,
  },

  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  tag: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  tagText: {
    fontSize: 12,
    fontWeight: "700",
  },

  card: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 16,
    marginTop: 14,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  cardText: {
    fontSize: 14,
    color: "#374151",
    lineHeight: 20,
  },
  listItem: {
    fontSize: 14,
    color: "#374151",
    marginBottom: 4,
  },

  floatingButton: {
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: "#2f5a36",
    paddingVertical: 14,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    elevation: 6,
  },
  applyText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
});
