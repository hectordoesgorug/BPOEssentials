export const imagePresets = {
  Instagram: [["Square post",1080,1080],["Portrait post",1080,1350],["Story / Reel",1080,1920],["Landscape post",1080,566]],
  Facebook: [["Shared image",1200,630],["Cover photo",851,315],["Event cover",1920,1005],["Story",1080,1920]],
  LinkedIn: [["Post image",1200,627],["Profile banner",1584,396],["Company logo",400,400]],
  "X / Twitter": [["Post image",1600,900],["Header",1500,500]],
  YouTube: [["Thumbnail",1280,720],["Channel banner",2560,1440]],
  Pinterest: [["Standard pin",1000,1500]],
  TikTok: [["Video cover",1080,1920]],
  Other: [["Profile photo",800,800],["Email header",600,200],["Website hero (Full HD)",1920,1080],["Zoom / Teams background",1920,1080],["Etsy listing",2000,2000]],
} as const;
