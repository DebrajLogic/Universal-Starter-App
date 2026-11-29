// Reusable labelled field for checkout details.
import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";

type CommonProps = {
  label: string;
  id: string;
  multiline?: boolean;
};

type InputProps = CommonProps & {
  multiline?: false;
  inputProps: InputHTMLAttributes<HTMLInputElement>;
};

type TextareaProps = CommonProps & {
  multiline: true;
  textareaProps: TextareaHTMLAttributes<HTMLTextAreaElement>;
};

export function CheckoutTextField(props: InputProps | TextareaProps) {
  const fieldClass =
    "mt-2 w-full rounded-lg border border-color_3 bg-color_1 px-3 py-3 outline-none focus:border-color_6";

  return (
    <label htmlFor={props.id} className="block text-sm">
      {props.label}
      {props.multiline ? (
        <textarea
          id={props.id}
          {...props.textareaProps}
          className={fieldClass + " " + (props.textareaProps.className || "")}
        />
      ) : (
        <input
          id={props.id}
          {...props.inputProps}
          className={fieldClass + " " + (props.inputProps.className || "")}
        />
      )}
    </label>
  );
}
