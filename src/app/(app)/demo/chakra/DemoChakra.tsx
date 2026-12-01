"use client";
/**
 * Demostración aislada de Chakra UI v3 – Milisen Narváez
 * Componentes compuestos por partes (Field.Root, Dialog.Root...) construidos sobre Ark UI y Zag.js:
 * el foco, el teclado y los atributos ARIA vienen incluidos.
 * El ChakraProvider envuelve SOLO esta página: no afecta al resto de la app (que usa Tailwind).
 */
import { useState } from "react";
import { Box, Button, ChakraProvider, CloseButton, defaultSystem, Dialog, Field, Heading, Input, Portal, Stack, Text } from "@chakra-ui/react";

export default function DemoChakra() {
  const [codigo, setCodigo] = useState("");
  const invalido = codigo.length > 0 && !/^[A-Z]{2,4}-\d{3}$/.test(codigo);

  return (
    <ChakraProvider value={defaultSystem}>
      <Box maxW="lg" mx="auto" p={{ base: 4, md: 8 }} bg="white" color="gray.800" borderRadius="xl" borderWidth="1px">
        <Stack gap="5">
          <Heading size="lg">Chakra UI v3</Heading>
          <Text color="gray.600">Formulario y diálogo accesibles con estilos mediante style props y tokens.</Text>

          <Field.Root required invalid={invalido}>
            <Field.Label>
              Código de materia <Field.RequiredIndicator />
            </Field.Label>
            <Input placeholder="PW-701" value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} />
            <Field.HelperText>Formato: 2 a 4 letras, guion y 3 números.</Field.HelperText>
            <Field.ErrorText>El código no tiene el formato correcto.</Field.ErrorText>
          </Field.Root>

          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button colorPalette="blue" disabled={!codigo || invalido}>
                Confirmar
              </Button>
            </Dialog.Trigger>
            <Portal>
              <Dialog.Backdrop />
              <Dialog.Positioner>
                <Dialog.Content>
                  <Dialog.Header>
                    <Dialog.Title>Confirmar materia</Dialog.Title>
                  </Dialog.Header>
                  <Dialog.Body>
                    <Text>¿Registrar la materia {codigo}? El foco queda atrapado en este diálogo y Escape lo cierra.</Text>
                  </Dialog.Body>
                  <Dialog.Footer>
                    <Dialog.ActionTrigger asChild>
                      <Button variant="outline">Cancelar</Button>
                    </Dialog.ActionTrigger>
                    <Dialog.ActionTrigger asChild>
                      <Button colorPalette="blue">Aceptar</Button>
                    </Dialog.ActionTrigger>
                  </Dialog.Footer>
                  <Dialog.CloseTrigger asChild>
                    <CloseButton size="sm" />
                  </Dialog.CloseTrigger>
                </Dialog.Content>
              </Dialog.Positioner>
            </Portal>
          </Dialog.Root>
        </Stack>
      </Box>
    </ChakraProvider>
  );
}
