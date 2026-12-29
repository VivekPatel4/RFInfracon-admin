import * as Icons from "../icons";

export const NAV_DATA = [
  {
    label: "MAIN MENU",
    items: [
      {
        title: "Dashboard",
        url: "/",
        icon: Icons.FourCircle,
        items: [],
      },
      {
        title: "Project",
        icon: Icons.PackageIcon,
        items: [
          {
            title: "Manage Project",
            url: "/project",
          },
          {
            title: "Create New Project",
            url: "/create-project",
          },
        ],
      },
      {
        title: "Blog",
        url: "/blog",
        icon: Icons.Alphabet,
        items: [
          {
            title: "Manage Blog",
            url: "/blogs",
          },
          {
            title: "Create New Blog",
            url: "/create-blog",
          },
        ],
      },
      {
        title: "Banners",
        icon: Icons.PhotoIcon,
        items: [
          {
            title: "Manage Banners",
            url: "/banners",
          },
          {
            title: "Create New Banner",
            url: "/create-banner",
          },
        ],
      },
      {
        title: "Manage Query",
        url: "/query",
        icon: Icons.ChatBubbleLeftRightIcon,
        items: [],
      },
      {
        title: "SEO Manager",
        url: "/seo",
        icon: Icons.GlobeIcon,
        items: [
          {
            title: "Manage SEO",
            url: "/seo",
          },
          {
            title: "Create SEO",
            url: "/create-seo",
          },
          {
            title: "URL Redirects",
            url: "/redirects",
          },
        ],
      },
    ],
  },
];

