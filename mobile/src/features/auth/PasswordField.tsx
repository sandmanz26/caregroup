import { useState, type ComponentProps } from 'react';
import { TextInput, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { PressableScale, Text, TextField, colors, space, type TextFieldProps } from '@/ui';

type PasswordFieldProps = Omit<TextFieldProps, 'secureTextEntry' | 'label'> & {
  label: string;
  ref?: ComponentProps<typeof TextInput>['ref'];
};

/** Secure text field with a show/hide toggle (44pt target, inside the field's right edge). */
export function PasswordField({ label, style, ref, ...rest }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <View style={{ gap: 6 }}>
      <Text variant="subhead" color={colors.textSecondary}>{label}</Text>
      <View>
        <TextField
          ref={ref}
          accessibilityLabel={label}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          style={[{ paddingRight: 52 }, style]}
          {...rest}
        />
        <PressableScale
          onPress={() => setVisible((v) => !v)}
          pressScale={0.92}
          accessibilityLabel={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          style={{ position: 'absolute', top: 3, right: space.xxs, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon size={20} color={colors.textTertiary} />
        </PressableScale>
      </View>
    </View>
  );
}
