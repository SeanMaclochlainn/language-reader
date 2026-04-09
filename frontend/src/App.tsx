import { useState, type JSX } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { appRoutes } from "./appRoutes";

function App(): JSX.Element {
  const [router] = useState(() => createBrowserRouter(appRoutes));

  return <RouterProvider router={router} />;
}

export default App;
