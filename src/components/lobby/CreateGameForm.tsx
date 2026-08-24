import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { toApiError } from "../../api/http";
import { useCreateGame } from "../../hooks/useGames";
import {
  createGameSchema,
  type CreateGameFormValues,
} from "../../validators/game.schema";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

/**
 * Formulario para crear una partida (React Hook Form + Zod, mismas reglas
 * que el backend). Al crearla navega a la sala de espera de la partida.
 */
export const CreateGameForm = () => {
  const navigate = useNavigate();
  const createGame = useCreateGame();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateGameFormValues>({
    resolver: zodResolver(createGameSchema),
    defaultValues: { title: "", maxPlayers: 4 },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const result = await createGame.mutateAsync(values);
      navigate(`/games/${result.game_id}`);
    } catch (error) {
      const apiError = toApiError(error);
      setError("root", { message: apiError.errors[0] ?? "Error inesperado." });
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Input
        label="Titulo de la partida"
        error={errors.title?.message}
        placeholder="Ej: Partida del sabado"
        {...register("title")}
      />
      <Input
        label="Maximo de jugadores"
        type="number"
        min={2}
        error={errors.maxPlayers?.message}
        {...register("maxPlayers", { valueAsNumber: true })}
      />
      {errors.root && (
        <p role="alert" className="text-sm text-uno-red">
          {errors.root.message}
        </p>
      )}
      <Button type="submit" className="mt-2" disabled={isSubmitting}>
        Crear partida
      </Button>
    </form>
  );
};
