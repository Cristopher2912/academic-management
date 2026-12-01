"use client";
/** Isolated Chakra UI v3 demonstration — Milisen Narváez. Ark UI and Zag.js provide keyboard, focus, and ARIA behavior. The provider wraps only this page. */
import { useState } from "react";
import { Box, Button, ChakraProvider, CloseButton, defaultSystem, Dialog, Field, Heading, Input, Portal, Stack, Text } from "@chakra-ui/react";

export default function ChakraDemo() {
  const [code, setCode] = useState("");
  const invalid = code.length > 0 && !/^[A-Z]{2,4}-\d{3}$/.test(code);

  return (
    <ChakraProvider value={defaultSystem}>
      <Box maxW="lg" mx="auto" p={{ base: 4, md: 8 }} bg="white" color="gray.800" borderRadius="xl" borderWidth="1px">
        <Stack gap="5">
          <Heading size="lg">Chakra UI v3</Heading>
          <Text color="gray.600">An accessible form and dialog styled with style props and tokens.</Text>

          <Field.Root required invalid={invalid}>
            <Field.Label>
              Course code <Field.RequiredIndicator />
            </Field.Label>
            <Input placeholder="PW-701" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
            <Field.HelperText>Format: 2 to 4 letters, a hyphen, and 3 digits.</Field.HelperText>
            <Field.ErrorText>The code does not match the required format.</Field.ErrorText>
          </Field.Root>

          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button colorPalette="blue" disabled={!code || invalid}>
                Confirm
              </Button>
            </Dialog.Trigger>
            <Portal>
              <Dialog.Backdrop />
              <Dialog.Positioner>
                <Dialog.Content>
                  <Dialog.Header>
                    <Dialog.Title>Confirm course</Dialog.Title>
                  </Dialog.Header>
                  <Dialog.Body>
                    <Text>Register course {code}? Focus stays within this dialog, and Escape closes it.</Text>
                  </Dialog.Body>
                  <Dialog.Footer>
                    <Dialog.ActionTrigger asChild>
                      <Button variant="outline">Cancel</Button>
                    </Dialog.ActionTrigger>
                    <Dialog.ActionTrigger asChild>
                      <Button colorPalette="blue">Confirm</Button>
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
