import { X } from '@tamagui/lucide-icons'
import { useState } from 'react'
import { GestureDetector, Gesture } from 'react-native-gesture-handler'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  withSpring,
  cancelAnimation,
  runOnJS,
} from 'react-native-reanimated'
import { Button, Stack, YStack, type YStackProps } from 'tamagui'

export interface LongPressRemovableProps extends YStackProps {
  /**
   * Callback when the remove button is pressed
   */
  onRemove?: () => void

  /**
   * Duration in milliseconds to trigger long press (default: 500)
   */
  longPressDuration?: number

  /**
   * Whether the component is in edit mode (shaking with remove button visible)
   */
  isEditing?: boolean

  /**
   * Callback when edit mode changes
   */
  onEditingChange?: (isEditing: boolean) => void

  /**
   * Custom remove button component
   */
  removeButton?: React.ReactNode

  /**
   * Position of the remove button (default: 'top-right')
   */
  removeButtonPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
}

/**
 * A Tamagui View component that can be long-pressed to enter edit mode.
 * In edit mode, it shakes and shows a remove button.
 *
 * @example
 * ```tsx
 * <LongPressRemovable onRemove={() => console.log('Remove clicked')}>
 *   <YStack padding="$4" backgroundColor="$blue5" borderRadius="$4">
 *     <Text>Long press me!</Text>
 *   </YStack>
 * </LongPressRemovable>
 * ```
 */
export function LongPressRemovable({
  children,
  onRemove,
  longPressDuration = 500,
  isEditing: controlledIsEditing,
  onEditingChange,
  removeButton,
  removeButtonPosition = 'top-right',
  ...stackProps
}: LongPressRemovableProps) {
  const [internalIsEditing, setInternalIsEditing] = useState(false)

  // Use controlled state if provided, otherwise use internal state
  const isEditing = controlledIsEditing !== undefined ? controlledIsEditing : internalIsEditing

  const setIsEditing = (value: boolean) => {
    if (controlledIsEditing === undefined) {
      setInternalIsEditing(value)
    }
    onEditingChange?.(value)
  }

  // Shared values for animations
  const rotation = useSharedValue(0)
  const scale = useSharedValue(1)

  // Long press gesture
  const longPress = Gesture.LongPress()
    .minDuration(longPressDuration)
    .onStart(() => {
      'worklet'
      if (!isEditing) {
        runOnJS(setIsEditing)(true)
        // Start shake animation
        rotation.value = withRepeat(
          withSequence(
            withTiming(-2, { duration: 50 }),
            withTiming(2, { duration: 100 }),
            withTiming(0, { duration: 50 })
          ),
          -1, // infinite
          false
        )
        // Subtle scale animation
        scale.value = withRepeat(
          withSequence(
            withTiming(1.02, { duration: 100 }),
            withTiming(1, { duration: 100 })
          ),
          -1,
          false
        )
      }
    })

  // Stop editing when tapping outside (optional - can be removed if not desired)
  const tap = Gesture.Tap()
    .maxDuration(longPressDuration - 100)
    .onEnd(() => {
      'worklet'
      if (isEditing) {
        runOnJS(setIsEditing)(false)
        cancelAnimation(rotation)
        cancelAnimation(scale)
        rotation.value = withTiming(0)
        scale.value = withTiming(1)
      }
    })

  const composed = Gesture.Exclusive(longPress, tap)

  // Animated styles
  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { rotate: `${rotation.value}deg` },
        { scale: scale.value },
      ],
    }
  })

  const handleRemove = () => {
    // Stop animations
    setIsEditing(false)
    cancelAnimation(rotation)
    cancelAnimation(scale)
    rotation.value = withTiming(0)
    scale.value = withTiming(1)

    onRemove?.()
  }

  // Calculate button position
  const getButtonPosition = () => {
    const baseStyle = {
      position: 'absolute' as const,
      zIndex: 10,
    }

    switch (removeButtonPosition) {
      case 'top-left':
        return { ...baseStyle, top: -8, left: -8 }
      case 'top-right':
        return { ...baseStyle, top: -8, right: -8 }
      case 'bottom-left':
        return { ...baseStyle, bottom: -8, left: -8 }
      case 'bottom-right':
        return { ...baseStyle, bottom: -8, right: -8 }
    }
  }

  return (
    <Stack position="relative" {...stackProps}>
      <GestureDetector gesture={composed}>
        <Animated.View style={animatedStyle}>
          <YStack>
            {children}
          </YStack>
        </Animated.View>
      </GestureDetector>

      {isEditing && (
        <YStack
          {...getButtonPosition()}
          animation="quick"
          enterStyle={{ scale: 0, opacity: 0 }}
          exitStyle={{ scale: 0, opacity: 0 }}
          scale={1}
          opacity={1}
        >
          {removeButton || (
            <Button
              circular
              size="$3"
              icon={X}
              backgroundColor="$red10"
              borderWidth={2}
              borderColor="$background"
              onPress={handleRemove}
              pressStyle={{
                scale: 0.9,
                backgroundColor: '$red11',
              }}
            />
          )}
        </YStack>
      )}
    </Stack>
  )
}
