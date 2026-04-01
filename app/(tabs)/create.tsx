import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, useLocalSearchParams } from 'expo-router';
import ConfettiCannon from 'react-native-confetti-cannon';
import LottieView from 'lottie-react-native';
import { Animations } from '../../components/ui/LottieAnimations';
import { ConfettiBurst } from '../../components/ui/ConfettiCelebration';
import PagerView from 'react-native-pager-view';
import { CATEGORIES, VISIBILITY_OPTIONS, EXPIRATION_OPTIONS } from '../../constants/categories';
import { Brand, Typography, Spacing, BorderRadius, Shadows, Font } from '../../constants/theme';
import { CategoryIcon } from '../../components/icons/CategoryIcons';
import CategoryBadge from '../../components/ui/CategoryBadge';
import { showToast } from '../../components/ui/Toast';
import { StoryService } from '../../services/stories';
import { StoryCategory, MediaType } from '../../lib/database.types';
import { EngagementPredictor, PriceIntelligence } from '../../services/intelligence';
import { Soul } from '../../services/soul';
import * as Location from 'expo-location';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_GAP = 16;
const CARD_WIDTH = (SCREEN_WIDTH - 20 * 2 - CARD_GAP) / 2;

export default function CreateScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const [step, setStep] = useState(params.category ? 2 : 1);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(params.category || null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [seats, setSeats] = useState(2);
  const [price, setPrice] = useState(0);
  const [isFree, setIsFree] = useState(true);
  const [selectedVisibility, setSelectedVisibility] = useState(3000);
  const [selectedExpiration, setSelectedExpiration] = useState(3);
  const [published, setPublished] = useState(false);

  const publishScale = useRef(new Animated.Value(0)).current;
  const publishFade = useRef(new Animated.Value(0)).current;
  const confettiRef = useRef<any>(null);
  const pagerRef = useRef<PagerView>(null);

  const totalSteps = 4;

  // If category was pre-selected from radial menu, jump to step 2
  useEffect(() => {
    if (params.category && pagerRef.current) {
      setTimeout(() => pagerRef.current?.setPage(1), 100);
    }
  }, [params.category]);

  const goNext = () => {
    if (step < totalSteps) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      pagerRef.current?.setPage(step); // step was 1-based before increment, so after setStep(step+1), step here = next 0-based index
    }
  };

  const goBack = () => {
    if (step > 1) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      pagerRef.current?.setPage(step - 2);
    }
  };

  const onPageSelected = useCallback((e: any) => {
    const newPage = e.nativeEvent.position + 1; // convert 0-based to 1-based
    setStep(prev => {
      if (prev !== newPage) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      return newPage;
    });
  }, []);

  const handleCategorySelect = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedCategory(id);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setSelectedImage(result.assets[0].uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handlePublish = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    try {
      // Get current location for the story
      let lat = 36.8065, lng = 10.1815; // Default: Tunis
      try {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        lat = loc.coords.latitude;
        lng = loc.coords.longitude;
      } catch {
        // Use default location if permission denied
      }

      await StoryService.createStory({
        category: selectedCategory as StoryCategory,
        title,
        description,
        mediaUri: selectedImage || undefined,
        mediaType: (selectedImage ? 'photo' : 'text') as MediaType,
        seats,
        price: isFree ? 0 : price,
        isFree,
        latitude: lat,
        longitude: lng,
        visibilityRadiusM: selectedVisibility,
        expirationHours: selectedExpiration,
      });
    } catch (err: any) {
      showToast('Error', err.message || 'Failed to publish story');
      return;
    }

    setPublished(true);
    setTimeout(() => confettiRef.current?.start(), 300);
    Animated.parallel([
      Animated.spring(publishScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(publishFade, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
    setTimeout(() => {
      router.push('/(tabs)');
    }, 2000);
  };

  const canProceed = () => {
    switch (step) {
      case 1: return !!selectedCategory;
      case 2: return true;
      case 3: return title.trim().length > 0;
      case 4: return true;
      default: return false;
    }
  };

  const getCategoryById = (id: string) => CATEGORIES.find(c => c.id === id);

  const STEP_META = [
    { label: 'Type', icon: 'apps' as const },
    { label: 'Media', icon: 'camera' as const },
    { label: 'Details', icon: 'pencil' as const },
    { label: 'Review', icon: 'checkmark-done' as const },
  ];

  const renderStepIndicator = () => (
    <View style={styles.progressContainer}>
      {STEP_META.map(({ label, icon }, i) => {
        const s = i + 1;
        const isDone = s < step;
        const isCurrent = s === step;
        const isActive = s <= step;
        return (
          <React.Fragment key={s}>
            {i > 0 && (
              <View style={styles.progressConnectorWrap}>
                <View style={[styles.progressConnector, isActive && styles.progressConnectorActive]} />
              </View>
            )}
            <View style={styles.progressStep}>
              {/* Glow ring behind current step */}
              {isCurrent && <View style={styles.progressGlow} />}
              <View style={[
                styles.progressDot,
                isActive && styles.progressDotActive,
                isCurrent && styles.progressDotCurrent,
              ]}>
                {isDone ? (
                  <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                ) : (
                  <Ionicons
                    name={icon}
                    size={isCurrent ? 16 : 13}
                    color={isActive ? '#FFFFFF' : 'rgba(46,42,42,0.2)'}
                  />
                )}
              </View>
              <Text style={[
                styles.progressLabel,
                isActive && styles.progressLabelActive,
                isCurrent && styles.progressLabelCurrent,
              ]}>
                {label}
              </Text>
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );

  const CATEGORY_ICONS: Record<string, string> = {
    hangout: 'people',
    ride: 'car-sport',
    tickets: 'ticket',
    event: 'sparkles',
    service: 'briefcase',
    activity: 'fitness',
  };

  const CATEGORY_DESCRIPTIONS: Record<string, string> = {
    hangout: 'Chill with new people',
    ride: 'Share a ride somewhere',
    tickets: 'Got extra tickets?',
    event: 'Host something special',
    service: 'Offer your skills',
    activity: 'Sports, gym & more',
  };

  const renderStep1 = () => (
    <ScrollView style={styles.stepScrollContent} showsVerticalScrollIndicator={false}>
      {/* Hero header area */}
      <View style={styles.step1Header}>
        <View style={styles.step1Badge}>
          <Ionicons name="sparkles" size={14} color={Brand.accentLight} />
          <Text style={styles.step1BadgeText}>STEP 1 OF 4</Text>
        </View>
        <Text style={styles.step1Title}>What are you{'\n'}putting out?</Text>
        <Text style={styles.step1Subtitle}>
          Pick one. You can always change it later.
        </Text>
      </View>

      <View style={styles.categoryGrid}>
        {CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              activeOpacity={0.8}
              onPress={() => handleCategorySelect(cat.id)}
              style={[styles.categoryCard, isSelected && styles.categoryCardSelected]}
              accessibilityRole="button"
              accessibilityLabel={`Select category ${cat.label}`}
            >
              <LinearGradient
                colors={isSelected ? cat.gradient : [cat.gradient[0] + 'CC', cat.gradient[1] + 'CC']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.categoryGradient}
              >
                {/* Glass overlay for depth */}
                <View style={styles.categoryGlassTop} pointerEvents="none" />

                {isSelected && (
                  <View style={styles.categoryCheckmark}>
                    <Ionicons name="checkmark-sharp" size={16} color={cat.color} />
                  </View>
                )}

                <View style={styles.categoryIconCircle}>
                  <Ionicons
                    name={CATEGORY_ICONS[cat.id] as any}
                    size={30}
                    color="#FFFFFF"
                  />
                </View>
                <View style={styles.categoryTextWrap}>
                  <Text style={styles.categoryLabel}>{cat.label}</Text>
                  <Text style={styles.categoryDesc}>
                    {CATEGORY_DESCRIPTIONS[cat.id]}
                  </Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );

  const renderStep2 = () => (
    <ScrollView style={styles.stepScrollContent} showsVerticalScrollIndicator={false}>
      {/* Hero header */}
      <View style={styles.step2Header}>
        <View style={styles.step1Badge}>
          <Ionicons name="camera" size={14} color={Brand.accentLight} />
          <Text style={styles.step1BadgeText}>STEP 2 OF 4</Text>
        </View>
        <Text style={styles.step1Title}>Make it{'\n'}visual</Text>
        <Text style={styles.step1Subtitle}>
          A great photo gets 3x more Knocks. Skip if you want.
        </Text>
      </View>

      {selectedImage ? (
        <View style={styles.imagePreviewContainer}>
          <Image source={{ uri: selectedImage }} style={styles.imagePreview} />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.3)']}
            style={styles.imagePreviewOverlay}
            pointerEvents="none"
          />
          <TouchableOpacity
            style={styles.removeImageBtn}
            onPress={() => setSelectedImage(null)}
          >
            <View style={styles.removeImageCircle}>
              <Ionicons name="close" size={18} color="#FFF" />
            </View>
          </TouchableOpacity>
          <View style={styles.imagePreviewBadge}>
            <Ionicons name="checkmark-circle" size={16} color="#5DBE8A" />
            <Text style={styles.imagePreviewBadgeText}>Looking great!</Text>
          </View>
        </View>
      ) : (
        <TouchableOpacity style={styles.mediaPlaceholder} activeOpacity={0.7} onPress={pickImage} accessibilityRole="button" accessibilityLabel="Pick an image">
          <View style={styles.mediaPlaceholderIconWrap}>
            <View style={styles.mediaPlaceholderIconRing}>
              <Ionicons name="cloud-upload-outline" size={32} color="rgba(46,42,42,0.5)" />
            </View>
          </View>
          <Text style={styles.mediaPlaceholderText}>Tap to upload</Text>
          <Text style={styles.mediaPlaceholderHint}>JPG, PNG or MP4 — up to 10 MB</Text>
        </TouchableOpacity>
      )}

      {/* Separator */}
      <View style={styles.mediaSeparator}>
        <View style={styles.mediaSeparatorLine} />
        <Text style={styles.mediaSeparatorText}>or choose source</Text>
        <View style={styles.mediaSeparatorLine} />
      </View>

      <View style={styles.mediaActions}>
        <TouchableOpacity style={styles.mediaActionBtn} activeOpacity={0.7} onPress={async () => {
          const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.8 });
          if (!result.canceled && result.assets[0]) { setSelectedImage(result.assets[0].uri); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }
        }}>
          <View style={[styles.mediaActionIcon, { backgroundColor: 'rgba(140,47,70,0.2)' }]}>
            <Ionicons name="camera-outline" size={22} color={Brand.primaryLight} />
          </View>
          <Text style={styles.mediaActionLabel}>Camera</Text>
          <Text style={styles.mediaActionHint}>Take a photo</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.mediaActionBtn} activeOpacity={0.7} onPress={async () => {
          const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.8, mediaTypes: ImagePicker.MediaTypeOptions.Videos });
          if (!result.canceled && result.assets[0]) { setSelectedImage(result.assets[0].uri); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }
        }}>
          <View style={[styles.mediaActionIcon, { backgroundColor: 'rgba(200,148,42,0.2)' }]}>
            <Ionicons name="videocam-outline" size={22} color={Brand.accentLight} />
          </View>
          <Text style={styles.mediaActionLabel}>Video</Text>
          <Text style={styles.mediaActionHint}>Record a clip</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.mediaActionBtn} activeOpacity={0.7} onPress={pickImage}>
          <View style={[styles.mediaActionIcon, { backgroundColor: 'rgba(61,153,112,0.2)' }]}>
            <Ionicons name="images-outline" size={22} color="#5DBE8A" />
          </View>
          <Text style={styles.mediaActionLabel}>Gallery</Text>
          <Text style={styles.mediaActionHint}>From library</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 120 }} />
    </ScrollView>
  );

  const renderStep3 = () => (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1 }}
    >
      <ScrollView style={styles.stepScrollContent} showsVerticalScrollIndicator={false}>
        {/* Hero header */}
        <View style={styles.step3Header}>
          <View style={styles.step1Badge}>
            <Ionicons name="pencil" size={14} color={Brand.accentLight} />
            <Text style={styles.step1BadgeText}>STEP 3 OF 4</Text>
          </View>
          <Text style={styles.step1Title}>Tell people{'\n'}about it</Text>
          <Text style={styles.step1Subtitle}>
            A good title and description attract the right people.
          </Text>
        </View>

        {/* Title field */}
        <View style={styles.formCard}>
          <View style={styles.formLabelRow}>
            <View style={styles.formLabelIcon}>
              <Ionicons name="text" size={14} color={Brand.primaryLight} />
            </View>
            <Text style={styles.formLabel}>Title</Text>
            <View style={styles.formRequired}>
              <Text style={styles.formRequiredText}>Required</Text>
            </View>
          </View>
          <TextInput
            style={styles.textInput}
            placeholder="Give it a catchy title"
            placeholderTextColor="rgba(46,42,42,0.2)"
            value={title}
            onChangeText={setTitle}
            maxLength={60}
          />
          <View style={styles.charCountRow}>
            <Text style={styles.charCountHint}>Keep it short and catchy</Text>
            <Text style={[styles.charCount, title.length > 50 && styles.charCountWarn]}>{title.length}/60</Text>
          </View>
        </View>

        {/* Description field */}
        <View style={styles.formCard}>
          <View style={styles.formLabelRow}>
            <View style={styles.formLabelIcon}>
              <Ionicons name="document-text-outline" size={14} color={Brand.accentLight} />
            </View>
            <Text style={styles.formLabel}>Description</Text>
          </View>
          <TextInput
            style={[styles.textInput, styles.textArea]}
            placeholder="What are you planning? Who should join?"
            placeholderTextColor="rgba(46,42,42,0.2)"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            maxLength={300}
          />
          <View style={styles.charCountRow}>
            <Text style={styles.charCountHint}>Optional but recommended</Text>
            <Text style={styles.charCount}>{description.length}/300</Text>
          </View>
        </View>

        {/* Seats + Price row */}
        <View style={styles.formRowPair}>
          {/* Seats */}
          <View style={[styles.formCard, styles.formCardHalf]}>
            <View style={styles.formLabelRow}>
              <View style={[styles.formLabelIcon, { backgroundColor: 'rgba(61,153,112,0.15)' }]}>
                <Ionicons name="people" size={14} color="#5DBE8A" />
              </View>
              <Text style={styles.formLabel}>Seats</Text>
            </View>
            <View style={styles.numberInputRow}>
              <TouchableOpacity
                style={styles.numberBtn}
                onPress={() => {
                  if (seats > 1) {
                    setSeats(seats - 1);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }
                }}
                activeOpacity={0.7}
              >
                <Ionicons name="remove" size={18} color={Brand.primaryLight} />
              </TouchableOpacity>
              <Text style={styles.numberValue}>{seats}</Text>
              <TouchableOpacity
                style={styles.numberBtn}
                onPress={() => {
                  if (seats < 50) {
                    setSeats(seats + 1);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }
                }}
                activeOpacity={0.7}
              >
                <Ionicons name="add" size={18} color={Brand.primaryLight} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Price */}
          <View style={[styles.formCard, styles.formCardHalf]}>
            <View style={styles.formLabelRow}>
              <View style={[styles.formLabelIcon, { backgroundColor: 'rgba(200,148,42,0.15)' }]}>
                <Ionicons name="cash" size={14} color={Brand.accentLight} />
              </View>
              <Text style={styles.formLabel}>Price</Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                setIsFree(!isFree);
                if (!isFree) setPrice(0);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              activeOpacity={0.7}
              style={styles.priceToggleWrap}
            >
              <View style={[styles.freeToggle, isFree && styles.freeToggleActive]}>
                <Text style={[styles.freeToggleText, isFree && styles.freeToggleTextActive]}>
                  {isFree ? 'Free' : 'Paid'}
                </Text>
              </View>
            </TouchableOpacity>
            {!isFree && (
              <View style={styles.priceInputRow}>
                <Text style={styles.currencySymbol}>TND</Text>
                <TextInput
                  style={styles.priceInput}
                  placeholder="0"
                  placeholderTextColor="rgba(46,42,42,0.2)"
                  value={price > 0 ? String(price) : ''}
                  onChangeText={(t) => setPrice(Number(t.replace(/[^0-9]/g, '')) || 0)}
                  keyboardType="number-pad"
                />
              </View>
            )}
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );

  const SUMMARY_ITEMS = [
    { icon: 'pricetag-outline' as const, label: 'Category', color: Brand.primaryLight },
    { icon: 'text-outline' as const, label: 'Title', color: Brand.accentLight },
    { icon: 'people-outline' as const, label: 'Seats', color: '#5DBE8A' },
    { icon: 'cash-outline' as const, label: 'Price', color: Brand.accentLight },
    { icon: 'eye-outline' as const, label: 'Visibility', color: Brand.primaryLight },
    { icon: 'time-outline' as const, label: 'Expires', color: '#5DBE8A' },
  ];

  const getSummaryValue = (label: string) => {
    switch (label) {
      case 'Category': return null; // handled separately with badge
      case 'Title': return title || '—';
      case 'Seats': return String(seats);
      case 'Price': return isFree ? 'Free' : `${price} TND`;
      case 'Visibility': return VISIBILITY_OPTIONS.find(o => o.value === selectedVisibility)?.label;
      case 'Expires': return EXPIRATION_OPTIONS.find(o => o.value === selectedExpiration)?.label;
      default: return '—';
    }
  };

  const renderStep4 = () => {
    const cat = getCategoryById(selectedCategory || '');
    return (
      <ScrollView style={styles.stepScrollContent} showsVerticalScrollIndicator={false}>
        {/* Hero header */}
        <View style={styles.step4Header}>
          <View style={styles.step1Badge}>
            <Ionicons name="rocket" size={14} color={Brand.accentLight} />
            <Text style={styles.step1BadgeText}>FINAL STEP</Text>
          </View>
          <Text style={styles.step1Title}>Almost{'\n'}there!</Text>
          <Text style={styles.step1Subtitle}>
            Fine-tune your reach and review everything before publishing.
          </Text>
        </View>

        {/* Visibility */}
        <View style={styles.formCard}>
          <View style={styles.formLabelRow}>
            <View style={[styles.formLabelIcon, { backgroundColor: 'rgba(140,47,70,0.15)' }]}>
              <Ionicons name="eye" size={14} color={Brand.primaryLight} />
            </View>
            <Text style={styles.formLabel}>Visibility Radius</Text>
          </View>
          <Text style={styles.settingHint}>How far does your Signal reach?</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.pillRow}>
              {VISIBILITY_OPTIONS.map((opt) => {
                const isActive = selectedVisibility === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => {
                      setSelectedVisibility(opt.value);
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}
                    activeOpacity={0.7}
                  >
                    {isActive ? (
                      <LinearGradient
                        colors={Brand.gradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.pill}
                      >
                        <Text style={styles.pillTextActive}>{opt.label}</Text>
                      </LinearGradient>
                    ) : (
                      <View style={styles.pill}>
                        <Text style={styles.pillText}>{opt.label}</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </View>

        {/* Expiration */}
        <View style={styles.formCard}>
          <View style={styles.formLabelRow}>
            <View style={[styles.formLabelIcon, { backgroundColor: 'rgba(61,153,112,0.15)' }]}>
              <Ionicons name="timer" size={14} color="#5DBE8A" />
            </View>
            <Text style={styles.formLabel}>Expiration</Text>
          </View>
          <Text style={styles.settingHint}>How long before it Fades?</Text>
          <View style={styles.pillRow}>
            {EXPIRATION_OPTIONS.map((opt) => {
              const isActive = selectedExpiration === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  onPress={() => {
                    setSelectedExpiration(opt.value);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  activeOpacity={0.7}
                >
                  {isActive ? (
                    <LinearGradient
                      colors={Brand.gradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.pill, styles.pillWide]}
                    >
                      <Text style={styles.pillTextActive}>{opt.label}</Text>
                    </LinearGradient>
                  ) : (
                    <View style={[styles.pill, styles.pillWide]}>
                      <Text style={styles.pillText}>{opt.label}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ── Summary Card ── */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View style={styles.summaryHeaderIcon}>
              <Ionicons name="clipboard-outline" size={16} color={Brand.accentLight} />
            </View>
            <Text style={styles.summaryTitle}>Summary</Text>
          </View>

          {SUMMARY_ITEMS.map((item, i) => (
            <React.Fragment key={item.label}>
              {i > 0 && <View style={styles.summaryDivider} />}
              <View style={styles.summaryRow}>
                <View style={[styles.summaryIconWrap, { backgroundColor: item.color + '18' }]}>
                  <Ionicons name={item.icon} size={14} color={item.color} />
                </View>
                <Text style={styles.summaryLabel}>{item.label}</Text>
                {item.label === 'Category' && cat ? (
                  <CategoryBadge categoryId={cat.id} variant="subtle" size="sm" />
                ) : item.label === 'Price' && isFree ? (
                  <View style={styles.summaryFreeBadge}>
                    <Text style={styles.summaryFreeText}>FREE</Text>
                  </View>
                ) : (
                  <Text style={styles.summaryValue} numberOfLines={1}>
                    {getSummaryValue(item.label)}
                  </Text>
                )}
              </View>
            </React.Fragment>
          ))}

          {selectedImage && (
            <>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryRow}>
                <View style={[styles.summaryIconWrap, { backgroundColor: 'rgba(93,190,138,0.1)' }]}>
                  <Ionicons name="image-outline" size={14} color="#5DBE8A" />
                </View>
                <Text style={styles.summaryLabel}>Media</Text>
                <View style={styles.summaryMediaBadge}>
                  <Ionicons name="checkmark-circle" size={14} color="#5DBE8A" />
                  <Text style={styles.summaryMediaText}>1 photo</Text>
                </View>
              </View>
            </>
          )}
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>
    );
  };

  if (published) {
    return (
      <View style={styles.publishedContainer}>
        <Image
          source={require('@/assets/images/bg-branded.jpeg')}
          style={StyleSheet.absoluteFillObject}
          contentFit="cover"
          pointerEvents="none"
        />
        <LinearGradient
          colors={['rgba(255,248,244,0.55)', 'rgba(247,239,234,0.5)', 'rgba(255,248,244,0.6)']}
          locations={[0, 0.5, 1]}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />
        <ConfettiBurst trigger={published} count={150} />
        <Animated.View
          style={[
            styles.publishedContent,
            {
              opacity: publishFade,
              transform: [{ scale: publishScale }],
            },
          ]}
        >
          <LottieView
            source={Animations.success}
            autoPlay
            loop={false}
            style={{ width: 180, height: 180 }}
          />
          <Text style={styles.publishedTitle}>You're Live!</Text>
          <Text style={styles.publishedSubtitle}>
            Your Signal is now on the Radar nearby
          </Text>
          <LottieView
            source={Animations.storyCreated}
            autoPlay
            loop
            style={{ width: 120, height: 120, marginTop: 16, opacity: 0.7 }}
          />
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* ── Branded background image ── */}
      <Image
        source={require('@/assets/images/bg-branded.jpeg')}
        style={StyleSheet.absoluteFillObject}
        contentFit="cover"
        pointerEvents="none"
      />
      <LinearGradient
        colors={['rgba(255,248,244,0.55)', 'rgba(247,239,234,0.5)', 'rgba(255,248,244,0.6)']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          {step > 1 ? (
            <TouchableOpacity onPress={goBack} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel="Go back">
              <View style={styles.headerBtn}>
                <Ionicons name="arrow-back" size={20} color="rgba(46,42,42,0.6)" />
              </View>
            </TouchableOpacity>
          ) : (
            <View style={{ width: 40 }} />
          )}
          <Text style={styles.headerTitle}>Create</Text>
          <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel="Close create story">
            <View style={styles.headerBtn}>
              <Ionicons name="close" size={22} color="rgba(46,42,42,0.6)" />
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Progress Tracker */}
      {renderStepIndicator()}

      {/* Swipeable pages */}
      <PagerView
        ref={pagerRef}
        style={styles.body}
        initialPage={0}
        onPageSelected={onPageSelected}
        overdrag={true}
      >
        <View key="1" style={styles.page}>{renderStep1()}</View>
        <View key="2" style={styles.page}>{renderStep2()}</View>
        <View key="3" style={styles.page}>{renderStep3()}</View>
        <View key="4" style={styles.page}>{renderStep4()}</View>
      </PagerView>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.footerInner}>
          {step === 2 && (
            <TouchableOpacity onPress={goNext} style={styles.skipBtn} activeOpacity={0.7}>
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
          )}
          {step < totalSteps ? (
            <TouchableOpacity
              onPress={goNext}
              disabled={!canProceed()}
              activeOpacity={0.85}
              style={styles.footerBtnWrapper}
              accessibilityRole="button"
              accessibilityLabel="Next step"
            >
              <View
                style={[
                  styles.footerBtn,
                  { backgroundColor: canProceed() ? Brand.primary : 'rgba(46,42,42,0.06)' },
                ]}
              >
                <Text style={[styles.footerBtnText, !canProceed() && { color: 'rgba(46,42,42,0.2)' }]}>
                  Next Step
                </Text>
                <Ionicons name="arrow-forward" size={20} color={canProceed() ? '#FFF' : 'rgba(46,42,42,0.2)'} />
              </View>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={handlePublish} activeOpacity={0.85} style={styles.footerBtnWrapper} accessibilityRole="button" accessibilityLabel="Publish story">
              <View style={[styles.footerBtn, { backgroundColor: Brand.primary }]}>
                <Ionicons name="location" size={20} color="#FFF" />
                <Text style={styles.footerBtnText}>Go Live</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8F4',
  },

  // Header
  header: {
    paddingTop: Platform.OS === 'ios' ? 58 : 42,
    paddingHorizontal: 16,
    paddingBottom: 8,
    zIndex: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: Font.displayBold,
    color: '#2E2A2A',
    flex: 1,
    textAlign: 'center',
    letterSpacing: -0.3,
  },

  // ── Progress Tracker — premium orbs with icons ──
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
  },
  progressStep: {
    alignItems: 'center',
    gap: 8,
    zIndex: 1,
    width: 56,
    position: 'relative',
  },
  progressConnectorWrap: {
    flex: 1,
    paddingTop: 17,
    paddingHorizontal: 0,
  },
  progressConnector: {
    height: 2,
    backgroundColor: 'rgba(46,42,42,0.05)',
    borderRadius: 1,
  },
  progressConnectorActive: {
    backgroundColor: Brand.primary,
    shadowColor: Brand.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 2,
  },
  progressGlow: {
    position: 'absolute',
    top: -6,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Brand.primary,
    opacity: 0.15,
  },
  progressDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(46,42,42,0.04)',
    borderWidth: 1.5,
    borderColor: 'rgba(46,42,42,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressDotActive: {
    backgroundColor: Brand.primary,
    borderColor: Brand.primaryLight,
    borderWidth: 1.5,
  },
  progressDotCurrent: {
    borderColor: Brand.accentLight,
    borderWidth: 2,
    shadowColor: Brand.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 6,
  },
  progressLabel: {
    fontSize: 10,
    fontFamily: Font.semibold,
    color: 'rgba(46,42,42,0.2)',
    textTransform: 'uppercase' as const,
    letterSpacing: 0.6,
  },
  progressLabelActive: {
    color: 'rgba(46,42,42,0.45)',
  },
  progressLabelCurrent: {
    color: '#FFFFFF',
    fontFamily: Font.bold,
  },

  // Body — PagerView needs flex: 1
  body: {
    flex: 1,
  },
  page: {
    flex: 1,
  },

  // Step content
  stepScrollContent: {
    flex: 1,
    paddingHorizontal: Spacing.screen,
  },
  stepTitle: {
    fontSize: 22,
    fontFamily: Font.displayBold,
    color: '#2E2A2A',
    marginBottom: 4,
    lineHeight: 28,
  },
  stepSubtitle: {
    fontSize: 14,
    fontFamily: Font.regular,
    color: 'rgba(46,42,42,0.35)',
    marginBottom: 24,
  },

  // ── Step 1: Hero header ──
  step1Header: {
    paddingTop: 8,
    paddingBottom: 28,
    gap: 10,
  },
  step1Badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(200,148,42,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(200,148,42,0.15)',
  },
  step1BadgeText: {
    fontSize: 11,
    fontFamily: Font.bold,
    color: Brand.accentLight,
    letterSpacing: 1.2,
  },
  step1Title: {
    fontSize: 30,
    fontFamily: Font.displayBold,
    color: '#2E2A2A',
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  step1Subtitle: {
    fontSize: 15,
    fontFamily: Font.regular,
    color: 'rgba(46,42,42,0.4)',
    lineHeight: 22,
  },

  // ── Category grid — premium gradient cards ──
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    paddingBottom: 140,
  },
  categoryCard: {
    width: (SCREEN_WIDTH - Spacing.screen * 2 - 14) / 2,
    height: 150,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(46,42,42,0.05)',
  },
  categoryCardSelected: {
    borderColor: 'rgba(46,42,42,0.25)',
    transform: [{ scale: 0.97 }],
  },
  categoryGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 18,
    paddingHorizontal: 12,
  },
  categoryGlassTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '45%',
    backgroundColor: 'rgba(46,42,42,0.05)',
    borderBottomLeftRadius: 80,
    borderBottomRightRadius: 80,
  },
  categoryCheckmark: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(46,42,42,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.08)',
  },
  categoryTextWrap: {
    alignItems: 'center',
    gap: 2,
  },
  categoryLabel: {
    fontSize: 15,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  categoryDesc: {
    fontSize: 11,
    fontFamily: Font.medium,
    color: 'rgba(46,42,42,0.55)',
    textAlign: 'center',
  },

  // ── Step 2: Header ──
  step2Header: {
    paddingTop: 8,
    paddingBottom: 24,
    gap: 10,
  },

  // ── Media placeholder (tap to upload) ──
  mediaPlaceholder: {
    height: 240,
    borderRadius: BorderRadius.card,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(46,42,42,0.12)',
    backgroundColor: 'rgba(46,42,42,0.03)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  mediaPlaceholderIconWrap: {
    marginBottom: 8,
  },
  mediaPlaceholderIconRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(46,42,42,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaPlaceholderText: {
    fontSize: 16,
    fontFamily: Font.semibold,
    color: '#2E2A2A',
  },
  mediaPlaceholderHint: {
    fontSize: 13,
    fontFamily: Font.regular,
    color: 'rgba(46,42,42,0.3)',
    textAlign: 'center',
  },

  // ── Image preview ──
  imagePreviewContainer: {
    height: 260,
    borderRadius: BorderRadius.card,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1.5,
    borderColor: 'rgba(46,42,42,0.08)',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  imagePreviewOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  removeImageBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
  },
  removeImageCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.12)',
  },
  imagePreviewBadge: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.08)',
  },
  imagePreviewBadgeText: {
    fontSize: 13,
    fontFamily: Font.semibold,
    color: '#FFFFFF',
  },

  // ── Separator ──
  mediaSeparator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginVertical: 24,
  },
  mediaSeparatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(46,42,42,0.05)',
  },
  mediaSeparatorText: {
    fontSize: 12,
    fontFamily: Font.medium,
    color: 'rgba(46,42,42,0.2)',
    textTransform: 'uppercase' as const,
    letterSpacing: 0.8,
  },

  // ── Media action buttons ──
  mediaActions: {
    flexDirection: 'row',
    gap: 12,
  },
  mediaActionBtn: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(46,42,42,0.04)',
    borderRadius: 20,
    paddingVertical: 20,
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.05)',
    gap: 4,
  },
  mediaActionIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.05)',
  },
  mediaActionLabel: {
    fontSize: 14,
    fontFamily: Font.bold,
    color: '#2E2A2A',
  },
  mediaActionHint: {
    fontSize: 11,
    fontFamily: Font.regular,
    color: 'rgba(46,42,42,0.3)',
  },

  // ── Step 3: Header ──
  step3Header: {
    paddingTop: 8,
    paddingBottom: 24,
    gap: 10,
  },

  // ── Form ──
  formCard: {
    backgroundColor: 'rgba(46,42,42,0.04)',
    borderRadius: 22,
    padding: 20,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.05)',
  },
  formCardHalf: {
    flex: 1,
    marginBottom: 0,
  },
  formRowPair: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  formLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  formLabelIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(140,47,70,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formLabel: {
    fontSize: 14,
    fontFamily: Font.semibold,
    color: '#2E2A2A',
    flex: 1,
  },
  formRequired: {
    backgroundColor: 'rgba(200,148,42,0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  formRequiredText: {
    fontSize: 10,
    fontFamily: Font.bold,
    color: Brand.accentLight,
    letterSpacing: 0.3,
  },
  formHint: {
    fontSize: 13,
    fontFamily: Font.regular,
    color: 'rgba(46,42,42,0.3)',
    marginBottom: 12,
  },
  textInput: {
    backgroundColor: 'rgba(46,42,42,0.03)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: Font.regular,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.05)',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
    paddingTop: 14,
  },
  charCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  charCountHint: {
    fontSize: 11,
    fontFamily: Font.regular,
    color: 'rgba(46,42,42,0.18)',
  },
  charCount: {
    fontSize: 12,
    fontFamily: Font.medium,
    color: 'rgba(46,42,42,0.25)',
  },
  charCountWarn: {
    color: Brand.accentLight,
  },
  numberInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  numberBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(140,47,70,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(140,47,70,0.25)',
  },
  numberValue: {
    fontSize: 30,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    minWidth: 36,
    textAlign: 'center',
  },
  priceToggleWrap: {
    alignItems: 'center',
  },
  freeToggle: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(46,42,42,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.08)',
  },
  freeToggleActive: {
    backgroundColor: Brand.success,
    borderColor: Brand.success,
  },
  freeToggleText: {
    fontSize: 14,
    fontFamily: Font.bold,
    color: 'rgba(46,42,42,0.5)',
  },
  freeToggleTextActive: {
    color: '#FFFFFF',
  },
  priceInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(46,42,42,0.03)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.05)',
    paddingHorizontal: 16,
    marginTop: 12,
  },
  currencySymbol: {
    fontSize: 15,
    fontFamily: Font.semibold,
    color: 'rgba(46,42,42,0.4)',
    marginRight: 8,
  },
  priceInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: Font.regular,
    color: '#FFFFFF',
    paddingVertical: 12,
  },

  // ── Step 4: Header ──
  step4Header: {
    paddingTop: 8,
    paddingBottom: 24,
    gap: 10,
  },
  settingHint: {
    fontSize: 13,
    fontFamily: Font.regular,
    color: 'rgba(46,42,42,0.25)',
    marginBottom: 14,
    marginTop: -6,
  },

  // ── Pills ──
  pillRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  pill: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(46,42,42,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.06)',
  },
  pillWide: {
    paddingHorizontal: 22,
  },
  pillText: {
    fontSize: 13,
    fontFamily: Font.semibold,
    color: 'rgba(46,42,42,0.45)',
  },
  pillTextActive: {
    fontSize: 13,
    fontFamily: Font.bold,
    color: '#FFF',
  },

  // ── Summary ──
  summaryCard: {
    backgroundColor: 'rgba(46,42,42,0.03)',
    borderRadius: BorderRadius.card,
    padding: 22,
    marginTop: 6,
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.05)',
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  summaryHeaderIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(200,148,42,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTitle: {
    fontSize: 16,
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 2,
  },
  summaryIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryLabel: {
    fontSize: 14,
    fontFamily: Font.regular,
    color: 'rgba(46,42,42,0.4)',
    flex: 1,
  },
  summaryValue: {
    fontSize: 14,
    fontFamily: Font.semibold,
    color: '#FFFFFF',
    maxWidth: '40%',
  },
  summaryFreeBadge: {
    backgroundColor: 'rgba(61,153,112,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  summaryFreeText: {
    fontSize: 11,
    fontFamily: Font.extrabold,
    color: '#5DBE8A',
    letterSpacing: 0.5,
  },
  summaryMediaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  summaryMediaText: {
    fontSize: 14,
    fontFamily: Font.semibold,
    color: '#5DBE8A',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: 'rgba(46,42,42,0.03)',
    marginVertical: 13,
  },

  // Footer — sits above the floating tab bar
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: Platform.OS === 'ios' ? 110 : 100,
  },
  footerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  skipBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  skipText: {
    fontSize: 16,
    fontFamily: Font.semibold,
    color: 'rgba(46,42,42,0.4)',
  },
  footerBtnWrapper: {
    flex: 1,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
    borderRadius: BorderRadius.full,
    gap: 8,
    ...Shadows.colored(Brand.primary),
  },
  footerBtnText: {
    fontSize: 18,
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },

  // Published
  publishedContainer: {
    flex: 1,
    backgroundColor: '#FFF8F4',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  publishedContent: {
    alignItems: 'center',
  },
  publishedRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: 'rgba(34, 197, 94, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  publishedIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Brand.success,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  publishedTitle: {
    fontSize: 24,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    marginBottom: 8,
  },
  publishedSubtitle: {
    fontSize: 16,
    fontFamily: Font.regular,
    color: 'rgba(46,42,42,0.5)',
    textAlign: 'center',
    lineHeight: 24,
  },
});
