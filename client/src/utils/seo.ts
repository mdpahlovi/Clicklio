const url = import.meta.env.VITE_APP_CLIENT;

const seo = ({
    title,
    description,
    keywords,
    image = "/screenshot.png",
}: {
    title: string;
    description?: string;
    image?: string;
    keywords?: string;
}) => {
    const tags = [
        { title },
        { name: "description", content: description },
        { name: "keywords", content: keywords },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:site", content: "@mdpahlovi_se" },
        { name: "twitter:creator", content: "@mdpahlovi_se" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: `${url}${image}` },
        { name: "twitter:url", content: url },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "Clicklio" },
        { property: "og:url", content: url },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: `${url}${image}` },
    ];

    return tags;
};

export default seo;
