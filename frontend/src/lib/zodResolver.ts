import { FieldValues, Resolver } from "react-hook-form";
import { ZodSchema } from "zod";

export function zodResolver<TFieldValues extends FieldValues = FieldValues>(
  schema: ZodSchema<any>
): Resolver<TFieldValues> {
  return async (values) => {
    try {
      const data = schema.parse(values);
      return {
        values: data,
        errors: {},
      };
    } catch (error: any) {
      if (error && error.errors) {
        const errors = error.errors.reduce((allErrors: any, currentError: any) => {
          const path = currentError.path.join(".");
          return {
            ...allErrors,
            [path]: {
              type: currentError.code,
              message: currentError.message,
            },
          };
        }, {});
        return {
          values: {},
          errors,
        };
      }
      return {
        values: {},
        errors: {
          root: {
            type: "validation",
            message: "Validation failed",
          },
        },
      };
    }
  };
}
