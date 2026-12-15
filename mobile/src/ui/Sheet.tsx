import { KeyboardAvoidingView, Modal, Platform, ScrollView, View, Pressable, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { Text } from './Text';
import { colors, radius, space } from './theme';

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onScroll?: ScrollViewProps['onScroll'];
  /**
   * Default true: children are laid out in the sheet's own ScrollView. Pass false when the child is a
   * virtualized list (FlatList/SectionList) that scrolls itself; never nest those inside a ScrollView.
   */
  scroll?: boolean;
};

/**
 * Bottom sheet. iOS uses the native page sheet (swipe-down to dismiss, system animation);
 * Android uses a slide-up modal with a dimmed backdrop and the hardware back button closing it.
 */
export function Sheet({ visible, onClose, title, children, footer, onScroll, scroll = true }: SheetProps) {
  const insets = useSafeAreaInsets();
  const isIOS = Platform.OS === 'ios';
  const header = (
    <View style={{ paddingTop: isIOS ? space.md : space.sm }}>
      <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border, marginBottom: space.sm }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xl, paddingBottom: space.sm, minHeight: 44 }}>
        <Text variant="title2" style={{ flex: 1 }} accessibilityRole="header" numberOfLines={2}>{title ?? ''}</Text>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Tutup" hitSlop={6}
          style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.separator, alignItems: 'center', justifyContent: 'center' }}>
          <X size={18} color={colors.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
  const body = (
    <KeyboardAvoidingView style={{ flex: isIOS ? 1 : 0, flexShrink: 1 }} behavior={Platform.OS === 'android' ? 'height' : undefined}>
      {header}
      {scroll ? (
        <ScrollView onScroll={onScroll} scrollEventThrottle={32} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode="interactive"
          contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxl + (footer ? 0 : insets.bottom), gap: space.md }}>
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: isIOS ? 1 : 0, flexShrink: 1, paddingBottom: footer ? 0 : insets.bottom }}>{children}</View>
      )}
      {footer ? <View style={{ paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: insets.bottom + space.md, borderTopWidth: 1, borderTopColor: colors.separator }}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );

  if (isIOS) {
    return (
      <Modal visible={visible} onRequestClose={onClose} animationType="slide" presentationStyle="pageSheet">
        <View style={{ flex: 1, backgroundColor: colors.surface }}>{body}</View>
      </Modal>
    );
  }
  return (
    <Modal visible={visible} onRequestClose={onClose} animationType="slide" transparent statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={{ ...StyleFill, backgroundColor: colors.overlay }} onPress={onClose} accessibilityRole="button" accessibilityLabel="Tutup" accessibilityHint="Ketuk untuk menutup lembar ini" />
        <View style={{ maxHeight: '90%', backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, overflow: 'hidden' }}>{body}</View>
      </View>
    </Modal>
  );
}

const StyleFill = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;
