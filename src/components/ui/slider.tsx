import * as SliderPrimitive from "@radix-ui/react-slider";
import type { ComponentProps } from "react";
export function Slider(props: ComponentProps<typeof SliderPrimitive.Root>) {
  return (
    <SliderPrimitive.Root className="slider" {...props}>
      <SliderPrimitive.Track className="slider-track">
        <SliderPrimitive.Range className="slider-range" />
      </SliderPrimitive.Track>
      {(props.value ?? props.defaultValue ?? [0]).map((_, i) => (
        <SliderPrimitive.Thumb
          key={i}
          className="slider-thumb"
          aria-label={i === 0 ? "Preço mínimo" : "Preço máximo"}
        />
      ))}
    </SliderPrimitive.Root>
  );
}
