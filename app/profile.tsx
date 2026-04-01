import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, Platform, Animated, ImageBackground, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { Brand, Font, BorderRadius, Spacing, Shadows } from '../constants/theme';
import { Storage } from '../utils/storage';
import { ProfileService } from '../services/profiles';
import { INTEREST_TOPICS } from '../constants/interests';
import { showToast } from '../components/ui/Toast';

export default function ProfileScreen() {
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const toggleInterest = (interest: string) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSelectedInterests(prev =>
      prev.includes(interest) ? prev.filter(i => i !== interest) : [...prev, interest]
    );
  };

  const pickImage = async (useCamera: boolean) => {
    const permission = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', `Please allow ${useCamera ? 'camera' : 'photo library'} access to add a profile photo.`);
      return;
    }
    const result = useCamera
      ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!fullName.trim()) {
      Alert.alert('Name required', 'Please enter your full name to continue.');
      return;
    }
    if (selectedInterests.length < 1) {
      Alert.alert('Pick interests', 'Select at least one interest to personalize your feed.');
      return;
    }

    setSaving(true);
    try {
      await ProfileService.updateProfile({
        name: fullName.trim(),
        bio: bio.trim() || null,
        location: city.trim() || null,
        phone: phone.trim() || null,
        interests: selectedInterests,
      });

      if (avatarUri) {
        await ProfileService.uploadAvatar(avatarUri);
      }

      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      Storage.setBool('onboarding_complete', true);
      showToast('Profile saved!', 'done');
      router.replace('/(tabs)');
    } catch (err: any) {
      Alert.alert('Save failed', err?.message || 'Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <ImageBackground
        source={require('@/assets/images/clouds.jpg')}
        style={styles.header}
        resizeMode="cover"
        blurRadius={8}
      >
        <LinearGradient
          colors={['rgba(109,32,53,0.7)', 'rgba(140,47,70,0.5)', 'transparent']}
          style={StyleSheet.absoluteFill}
        />
        <Text style={styles.headerTitle}>Complete Your Profile</Text>
        <Text style={styles.headerSubtitle}>Join the TawTaw community</Text>
      </ImageBackground>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Photo Circles */}
        <Animated.View
          style={[
            styles.circlesContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }
          ]}
        >
          <TouchableOpacity
            style={styles.circleWrapper}
            onPress={() => pickImage(false)}
            accessibilityRole="button"
            accessibilityLabel="Add photo"
          >
            <LinearGradient
              colors={[Brand.primaryLight, Brand.primaryDark]}
              style={styles.circle}
            >
              {avatarUri ? (
                <ImageBackground source={{ uri: avatarUri }} style={styles.circle} imageStyle={{ borderRadius: 45 }}>
                  <View style={{ backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 45, flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <Ionicons name="pencil" size={24} color="#FFFFFF" />
                  </View>
                </ImageBackground>
              ) : (
                <Ionicons name="add" size={36} color="#FFFFFF" />
              )}
            </LinearGradient>
            <Text style={styles.circleLabel}>{avatarUri ? 'Change' : 'Add Photo'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.circleWrapper}
            onPress={() => pickImage(true)}
            accessibilityRole="button"
            accessibilityLabel="Take photo with camera"
          >
            <View style={styles.circleOutline}>
              <View style={styles.circleInner}>
                <Ionicons name="camera" size={32} color={Brand.primary} />
              </View>
            </View>
            <Text style={styles.circleLabel}>Camera</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.circleWrapper}
            onPress={() => pickImage(false)}
            accessibilityRole="button"
            accessibilityLabel="Choose photo from gallery"
          >
            <View style={styles.circleOutline}>
              <View style={styles.circleInner}>
                <Ionicons name="images" size={32} color={Brand.primary} />
              </View>
            </View>
            <Text style={styles.circleLabel}>Gallery</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Form */}
        <Animated.View
          style={[
            styles.formCard,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }
          ]}
        >
          <View style={styles.formInner}>
            <View style={styles.inputGroup}>
              <Ionicons name="person-outline" size={20} color={Brand.primary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                placeholderTextColor={Brand.textTertiary}
                value={fullName}
                onChangeText={setFullName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Ionicons name="mail-outline" size={20} color={Brand.primary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email Address"
                placeholderTextColor={Brand.textTertiary}
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View style={styles.inputGroup}>
              <Ionicons name="call-outline" size={20} color={Brand.primary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Phone Number"
                placeholderTextColor={Brand.textTertiary}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
              />
            </View>

            <View style={styles.inputGroup}>
              <Ionicons name="location-outline" size={20} color={Brand.primary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="City"
                placeholderTextColor={Brand.textTertiary}
                value={city}
                onChangeText={setCity}
              />
            </View>

            <View style={styles.inputGroup}>
              <Ionicons name="text-outline" size={20} color={Brand.primary} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, styles.bioInput]}
                placeholder="Tell us about yourself..."
                placeholderTextColor={Brand.textTertiary}
                multiline
                numberOfLines={3}
                value={bio}
                onChangeText={setBio}
              />
            </View>
          </View>
        </Animated.View>

        {/* Interests Section */}
        <Animated.View
          style={[
            styles.interestsCard,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }
          ]}
        >
          <View style={styles.interestsInner}>
            <Text style={styles.sectionTitle}>Your Interests</Text>
            <View style={styles.interestsGrid}>
              {INTEREST_TOPICS.map((item) => {
                const isSelected = selectedInterests.includes(item.id);
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.interestTag, isSelected && styles.interestTagSelected]}
                    onPress={() => toggleInterest(item.id)}
                  >
                    <Text style={[styles.interestText, isSelected && styles.interestTextSelected]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </Animated.View>

        {/* Save Button */}
        <Animated.View
          style={[
            styles.buttonContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }
          ]}
        >
          <TouchableOpacity
            style={[styles.saveButton, saving && { opacity: 0.7 }]}
            onPress={handleSave}
            activeOpacity={0.85}
            disabled={saving}
            accessibilityRole="button"
            accessibilityLabel="Complete profile"
          >
            <LinearGradient
              colors={[Brand.primaryLight, Brand.primary, Brand.primaryDark]}
              style={styles.saveButtonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Ionicons name="checkmark-circle" size={28} color="#FFFFFF" />
              )}
              <Text style={styles.saveButtonText}>{saving ? 'Saving...' : 'Complete Profile'}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: Spacing.screen,
    alignItems: 'center',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
    ...Shadows.lg,
  },
  headerTitle: {
    fontSize: 38,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 8,
    textAlign: 'center',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  circlesContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    marginTop: 20,
    marginBottom: 30,
    paddingHorizontal: Spacing.screen,
    gap: 20,
  },
  circleWrapper: {
    alignItems: 'center',
    flex: 1,
  },
  circle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.md,
  },
  circleOutline: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    borderColor: Brand.primary,
    padding: 3,
  },
  circleInner: {
    flex: 1,
    borderRadius: 42,
    backgroundColor: Brand.surfaceSecondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleLabel: {
    fontSize: 13,
    fontFamily: Font.semibold,
    color: Brand.text,
    marginTop: 10,
    textAlign: 'center',
  },
  formCard: {
    marginHorizontal: Spacing.screen,
    marginBottom: 20,
    borderRadius: BorderRadius.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Brand.border,
    backgroundColor: Brand.surface,
    ...Shadows.md,
  },
  formInner: {
    padding: 24,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.surfaceSecondary,
    borderRadius: BorderRadius.button,
    paddingHorizontal: 16,
    paddingVertical: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontFamily: Font.regular,
    color: Brand.text,
    paddingVertical: 14,
  },
  bioInput: {
    paddingTop: 14,
    paddingBottom: 14,
    textAlignVertical: 'top',
  },
  interestsCard: {
    marginHorizontal: Spacing.screen,
    marginBottom: 20,
    borderRadius: BorderRadius.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Brand.border,
    backgroundColor: Brand.surface,
    ...Shadows.md,
  },
  interestsInner: {
    padding: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: Font.displayBold,
    color: Brand.text,
    marginBottom: 16,
    letterSpacing: 0.3,
  },
  interestsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  interestTag: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: BorderRadius.full,
    backgroundColor: Brand.surfaceSecondary,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  interestTagSelected: {
    backgroundColor: Brand.primary + '18',
    borderColor: Brand.primary,
  },
  interestText: {
    fontSize: 15,
    fontFamily: Font.semibold,
    color: Brand.textSecondary,
  },
  interestTextSelected: {
    color: Brand.primary,
  },
  buttonContainer: {
    marginHorizontal: Spacing.screen,
    marginTop: 10,
  },
  saveButton: {
    borderRadius: BorderRadius.button,
    overflow: 'hidden',
    ...Shadows.md,
  },
  saveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 12,
  },
  saveButtonText: {
    fontSize: 20,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  bottomSpacer: {
    height: 20,
  },
});
