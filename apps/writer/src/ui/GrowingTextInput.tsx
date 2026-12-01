// Multiline input that grows with its content on every platform (RN Web does not auto-size).
import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

export function GrowingTextInput({
  minHeight = 26,
  style,
  onContentSizeChange,
  ...props
}: TextInputProps & { minHeight?: number; ref?: Ref<ComponentRef<typeof TextInput>> }): ReactNode {
  const [contentHeight, setContentHeight] = useState(0);
  const height = Math.max(minHeight, contentHeight);
  return (
    <TextInput
      multiline
      scrollEnabled={false}
      {...props}
      onContentSizeChange={(e) => {
        setContentHeight(Math.ceil(e.nativeEvent.contentSize.height));
        onContentSizeChange?.(e);
      }}
      style={[style, { height }]}
    />
  );
}
