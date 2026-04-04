import { Outlet } from "react-router-dom";
import {
  Box,
  Flex,
  Drawer,
  Portal,
  CloseButton,
} from "@chakra-ui/react";
import { useState } from "react";
import Sidebar, { SidebarContent } from "./Sidebar";
import Topbar from "./Topbar";

export default function AppShell() {
  const [open, setOpen] = useState(false);

  return (
    <Flex minH="100vh" bg="gray.50">
      <Sidebar />

      <Drawer.Root open={open} onOpenChange={(e) => setOpen(e.open)} placement="start">
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content maxW="280px">
              <Drawer.Header borderBottom="1px solid" borderColor="gray.200">
                <Flex align="center" justify="space-between">
                  <Box fontWeight="bold">Menú</Box>
                  <Drawer.CloseTrigger asChild>
                    <CloseButton />
                  </Drawer.CloseTrigger>
                </Flex>
              </Drawer.Header>

              <Drawer.Body p="4">
                <SidebarContent onNavigate={() => setOpen(false)} />
              </Drawer.Body>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>

      <Flex direction="column" flex="1" minW="0">
        <Box
          borderBottom="1px solid"
          borderColor="gray.200"
          bg="white"
          position={{ base: "static", md: "sticky" }}
          top={{ base: "auto", md: "0" }}
          zIndex={{ base: "auto", md: "10" }}
        >
          <Topbar onOpenMenu={() => setOpen(true)} />
        </Box>

        <Box
          flex="1"
          overflow="auto"
          px={{ base: "4", md: "8" }}
          py="6"
          maxW="1600px"
          w="full"
          mx="auto"
        >
          <Outlet />
        </Box>
      </Flex>
    </Flex>
  );
}