import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chevron } from './Chevron';
import { GALLERY_PHOTOS, type Masthead } from '../theme/mastheads';
import { font, radius, space, type } from '../theme/tokens';

interface PhotoLightboxContextValue {
  openPhoto: (photo: Masthead) => void;
  openGallery: () => void;
}

const PhotoLightboxContext = createContext<PhotoLightboxContextValue>({
  openPhoto: () => {},
  openGallery: () => {},
});

export function usePhotoLightbox() {
  return useContext(PhotoLightboxContext);
}

export function PhotoLightboxProvider({ children }: { children: ReactNode }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const insets = useSafeAreaInsets();

  const openPhoto = useCallback((photo: Masthead) => {
    const idx = GALLERY_PHOTOS.findIndex((p) => p.id === photo.id);
    setActiveIndex(idx >= 0 ? idx : 0);
  }, []);

  const openGallery = useCallback(() => {
    setActiveIndex(0);
  }, []);

  const close = useCallback(() => setActiveIndex(null), []);

  const step = useCallback((delta: number) => {
    setActiveIndex((prev) => {
      if (prev === null) return null;
      return (prev + delta + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length;
    });
  }, []);

  const value = useMemo(() => ({ openPhoto, openGallery }), [openPhoto, openGallery]);
  const photo = activeIndex !== null ? GALLERY_PHOTOS[activeIndex] : null;

  return (
    <PhotoLightboxContext.Provider value={value}>
      {children}

      <Modal
        visible={photo !== null}
        transparent
        animationType="fade"
        onRequestClose={close}
        statusBarTranslucent
      >
        {photo ? (
          <View style={styles.backdrop}>
            <LinearGradient
              colors={['rgba(24, 9, 14, 0.96)', 'rgba(38, 13, 21, 0.98)', 'rgba(18, 7, 11, 0.99)']}
              style={StyleSheet.absoluteFill}
            />

            {/* Top header bar */}
            <View style={[styles.topBar, { paddingTop: Math.max(insets.top + 10, 18) }]}>
              <View style={styles.counterPill}>
                <View style={styles.counterDot} />
                <Text style={[type.micro, styles.counterText]}>
                  Darshan Gallery · {(activeIndex ?? 0) + 1} / {GALLERY_PHOTOS.length}
                </Text>
              </View>

              <Pressable
                onPress={close}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close photo viewer"
                style={({ pressed }) => [styles.closeBtn, pressed && { opacity: 0.72 }]}
              >
                <Text style={styles.closeGlyph}>✕</Text>
              </Pressable>
            </View>

            {/* Full uncropped photograph frame */}
            <View style={styles.stage}>
              <Pressable
                onPress={() => step(-1)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Previous photograph"
                style={({ pressed }) => [styles.arrowBtn, pressed && { opacity: 0.7 }]}
              >
                <Chevron direction="left" color="#FFFDF9" size={10} weight={2.2} />
              </Pressable>

              <View style={styles.frame}>
                <Image
                  source={photo.source}
                  style={styles.fullImage}
                  contentFit="contain"
                  transition={220}
                  cachePolicy="memory-disk"
                />
              </View>

              <Pressable
                onPress={() => step(1)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Next photograph"
                style={({ pressed }) => [styles.arrowBtn, pressed && { opacity: 0.7 }]}
              >
                <Chevron direction="right" color="#FFFDF9" size={10} weight={2.2} />
              </Pressable>
            </View>

            {/* Caption + filmstrip thumbnails */}
            <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 12, 18) }]}>
              <View style={styles.captionWrap}>
                <Text style={styles.captionTitle} numberOfLines={1}>
                  {photo.title}
                </Text>
                <Text style={styles.captionSub} numberOfLines={1}>
                  {photo.caption} · {photo.credit}
                </Text>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.thumbStrip}
              >
                {GALLERY_PHOTOS.map((item, idx) => {
                  const selected = idx === activeIndex;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => setActiveIndex(idx)}
                      style={[
                        styles.thumbWrap,
                        selected && styles.thumbSelected,
                      ]}
                    >
                      <Image
                        source={item.source}
                        style={styles.thumbImg}
                        contentFit="cover"
                        contentPosition={item.position}
                        cachePolicy="memory-disk"
                      />
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        ) : null}
      </Modal>
    </PhotoLightboxContext.Provider>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.md + 4,
    paddingBottom: space.sm,
  },
  counterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 240, 218, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(251, 194, 82, 0.35)',
  },
  counterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FBC252',
  },
  counterText: {
    color: '#FFFDF9',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 240, 218, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 224, 178, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeGlyph: {
    color: '#FFFDF9',
    fontSize: 15,
    fontFamily: font.bold,
  },
  stage: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
    gap: space.xs + 2,
  },
  arrowBtn: {
    width: 36,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255, 240, 218, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 224, 178, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    flex: 1,
    height: '100%',
    maxWidth: 680,
    maxHeight: 560,
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: 'rgba(12, 5, 8, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(251, 194, 82, 0.28)',
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  bottomBar: {
    paddingTop: space.md,
    gap: space.md,
  },
  captionWrap: {
    alignItems: 'center',
    paddingHorizontal: space.lg,
    gap: 2,
  },
  captionTitle: {
    color: '#FFFDF9',
    fontFamily: font.extrabold,
    fontSize: 17,
    letterSpacing: -0.3,
  },
  captionSub: {
    color: 'rgba(255, 241, 224, 0.72)',
    fontFamily: font.medium,
    fontSize: 12,
  },
  thumbStrip: {
    paddingHorizontal: space.md,
    gap: 8,
    alignItems: 'center',
  },
  thumbWrap: {
    width: 48,
    height: 48,
    borderRadius: radius.sm + 2,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 224, 178, 0.25)',
    opacity: 0.62,
  },
  thumbSelected: {
    width: 54,
    height: 54,
    borderWidth: 2,
    borderColor: '#FBC252',
    opacity: 1,
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
});
