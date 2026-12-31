import * as migration_20261114_174733_initial from './20261114_174733_initial';
import * as migration_20261114_185711_blob_object_key from './20261114_185711_blob_object_key';
import * as migration_20261114_221832_forms_email from './20261114_221832_forms_email';
import * as migration_20261114_224927_seo_search from './20261114_224927_seo_search';
import * as migration_20261115_000930_media_documents_folders from './20261115_000930_media_documents_folders';
import * as migration_20261115_002446_permissions_invites from './20261115_002446_permissions_invites';
import * as migration_20261115_010944_thread_g_analytics from './20261115_010944_thread_g_analytics';
import * as migration_20261115_012311_school_features from './20261115_012311_school_features';
import * as migration_20261115_015924_branding_video from './20261115_015924_branding_video';
import * as migration_20261115_120000_order_versions from './20261115_120000_order_versions';
import * as migration_20261115_121541_theme_dark_css from './20261115_121541_theme_dark_css';
import * as migration_20261115_123520_structured_data from './20261115_123520_structured_data';
import * as migration_20261115_124153_domains_ai_crawlers from './20261115_124153_domains_ai_crawlers';
import * as migration_20261115_211611_merge_seo_stack from './20261115_211611_merge_seo_stack';
import * as migration_20261115_235935_style_themes from './20261115_235935_style_themes';
import * as migration_20261116_012643_layouts_l2 from './20261116_012643_layouts_l2';
import * as migration_20261116_023152_wake_patterns from './20261116_023152_wake_patterns';
import * as migration_20261116_031341_changing_words_text from './20261116_031341_changing_words_text';
import * as migration_20261116_113637_canterbury_patterns from './20261116_113637_canterbury_patterns';
import * as migration_20261116_153825_drop_intro_subheadings from './20261116_153825_drop_intro_subheadings';
import * as migration_20261116_164538_shared_section_colour from './20261116_164538_shared_section_colour';
import * as migration_20261117_014843_schoolbox_themes from './20261117_014843_schoolbox_themes';
import * as migration_20261117_104230_side_button_icons from './20261117_104230_side_button_icons';
import * as migration_20261117_111456_mcp_keys from './20261117_111456_mcp_keys';
import * as migration_20261118_015443_hero_bunny_video from './20261118_015443_hero_bunny_video';
import * as migration_20261118_020923_media_auto_alt from './20261118_020923_media_auto_alt';
import * as migration_20261118_021736_drop_sort_order from './20261118_021736_drop_sort_order';
import * as migration_20261118_024244_two_factor from './20261118_024244_two_factor';
import * as migration_20261118_144205_schoolbox_setup_spots from './20261118_144205_schoolbox_setup_spots';
import * as migration_20261118_160316_mcp_upload_photo from './20261118_160316_mcp_upload_photo';
import * as migration_20261118_173406_mcp_preview_link from './20261118_173406_mcp_preview_link';
import * as migration_20261119_143833_heading_one_box from './20261119_143833_heading_one_box';
import * as migration_20261119_150651_card_grid_review from './20261119_150651_card_grid_review';
import * as migration_20261119_155243_links_videos_library from './20261119_155243_links_videos_library';
import * as migration_20261119_170557_split_gallery_layout from './20261119_170557_split_gallery_layout';
import * as migration_20261119_173616_announcement_popups from './20261119_173616_announcement_popups';
import * as migration_20261119_182905_rich_descriptions_staff_bio from './20261119_182905_rich_descriptions_staff_bio';
import * as migration_20261119_184651_programs_are_pages from './20261119_184651_programs_are_pages';
import * as migration_20261120_184144_tabs_merge from './20261120_184144_tabs_merge';
import * as migration_20261120_195000_drop_old_programs from './20261120_195000_drop_old_programs';
import * as migration_20261120_195659_announcement_status_tracking from './20261120_195659_announcement_status_tracking';
import * as migration_20261124_110930_design_fidelity from './20261124_110930_design_fidelity';
import * as migration_20261124_165737_design_match_elements from './20261124_165737_design_match_elements';
import * as migration_20261203_192646_mcp_create_site_upload_docs from './20261203_192646_mcp_create_site_upload_docs';
import * as migration_20261218_190022_spotlight_stage_screen from './20261218_190022_spotlight_stage_screen';
import * as migration_20261218_191514_spotlight_chrome_options from './20261218_191514_spotlight_chrome_options';
import * as migration_20261223_153543_mcp_publish_tool from './20261223_153543_mcp_publish_tool';
import * as migration_20261223_175757_parent_resources from './20261223_175757_parent_resources';
import * as migration_20261223_184500_mcp_preview_image from './20261223_184500_mcp_preview_image';
import * as migration_20261223_190447_icons_lock_shield from './20261223_190447_icons_lock_shield';
import * as migration_20261223_201739_slab_fonts from './20261223_201739_slab_fonts';
import * as migration_20261229_013716_app_connection from './20261229_013716_app_connection';
import * as migration_20261229_054828_school_app_code_alerts from './20261229_054828_school_app_code_alerts';
import * as migration_20261229_120913_alerts_from_banner_connect from './20261229_120913_alerts_from_banner_connect';
import * as migration_20261230_170949_banner_connect_forms from './20261230_170949_banner_connect_forms';
import * as migration_20261230_213230_staff_grades from './20261230_213230_staff_grades';
import * as migration_20261231_005819_event_no_school from './20261231_005819_event_no_school';
import * as migration_20261231_035900_tuition_packets from './20261231_035900_tuition_packets';
import * as migration_20261231_042406_timeline from './20261231_042406_timeline';
import * as migration_20261231_204142_school_review from './20261231_204142_school_review';

export const migrations = [
  {
    up: migration_20261114_174733_initial.up,
    down: migration_20261114_174733_initial.down,
    name: '20261114_174733_initial',
  },
  {
    up: migration_20261114_185711_blob_object_key.up,
    down: migration_20261114_185711_blob_object_key.down,
    name: '20261114_185711_blob_object_key',
  },
  {
    up: migration_20261114_221832_forms_email.up,
    down: migration_20261114_221832_forms_email.down,
    name: '20261114_221832_forms_email',
  },
  {
    up: migration_20261114_224927_seo_search.up,
    down: migration_20261114_224927_seo_search.down,
    name: '20261114_224927_seo_search',
  },
  {
    up: migration_20261115_000930_media_documents_folders.up,
    down: migration_20261115_000930_media_documents_folders.down,
    name: '20261115_000930_media_documents_folders',
  },
  {
    up: migration_20261115_002446_permissions_invites.up,
    down: migration_20261115_002446_permissions_invites.down,
    name: '20261115_002446_permissions_invites',
  },
  {
    up: migration_20261115_010944_thread_g_analytics.up,
    down: migration_20261115_010944_thread_g_analytics.down,
    name: '20261115_010944_thread_g_analytics',
  },
  {
    up: migration_20261115_012311_school_features.up,
    down: migration_20261115_012311_school_features.down,
    name: '20261115_012311_school_features',
  },
  {
    up: migration_20261115_015924_branding_video.up,
    down: migration_20261115_015924_branding_video.down,
    name: '20261115_015924_branding_video',
  },
  {
    up: migration_20261115_120000_order_versions.up,
    down: migration_20261115_120000_order_versions.down,
    name: '20261115_120000_order_versions',
  },
  {
    up: migration_20261115_121541_theme_dark_css.up,
    down: migration_20261115_121541_theme_dark_css.down,
    name: '20261115_121541_theme_dark_css',
  },
  {
    up: migration_20261115_123520_structured_data.up,
    down: migration_20261115_123520_structured_data.down,
    name: '20261115_123520_structured_data',
  },
  {
    up: migration_20261115_124153_domains_ai_crawlers.up,
    down: migration_20261115_124153_domains_ai_crawlers.down,
    name: '20261115_124153_domains_ai_crawlers',
  },
  {
    up: migration_20261115_211611_merge_seo_stack.up,
    down: migration_20261115_211611_merge_seo_stack.down,
    name: '20261115_211611_merge_seo_stack',
  },
  {
    up: migration_20261115_235935_style_themes.up,
    down: migration_20261115_235935_style_themes.down,
    name: '20261115_235935_style_themes',
  },
  {
    up: migration_20261116_012643_layouts_l2.up,
    down: migration_20261116_012643_layouts_l2.down,
    name: '20261116_012643_layouts_l2',
  },
  {
    up: migration_20261116_023152_wake_patterns.up,
    down: migration_20261116_023152_wake_patterns.down,
    name: '20261116_023152_wake_patterns',
  },
  {
    up: migration_20261116_031341_changing_words_text.up,
    down: migration_20261116_031341_changing_words_text.down,
    name: '20261116_031341_changing_words_text',
  },
  {
    up: migration_20261116_113637_canterbury_patterns.up,
    down: migration_20261116_113637_canterbury_patterns.down,
    name: '20261116_113637_canterbury_patterns',
  },
  {
    up: migration_20261116_153825_drop_intro_subheadings.up,
    down: migration_20261116_153825_drop_intro_subheadings.down,
    name: '20261116_153825_drop_intro_subheadings',
  },
  {
    up: migration_20261116_164538_shared_section_colour.up,
    down: migration_20261116_164538_shared_section_colour.down,
    name: '20261116_164538_shared_section_colour',
  },
  {
    up: migration_20261117_014843_schoolbox_themes.up,
    down: migration_20261117_014843_schoolbox_themes.down,
    name: '20261117_014843_schoolbox_themes',
  },
  {
    up: migration_20261117_104230_side_button_icons.up,
    down: migration_20261117_104230_side_button_icons.down,
    name: '20261117_104230_side_button_icons',
  },
  {
    up: migration_20261117_111456_mcp_keys.up,
    down: migration_20261117_111456_mcp_keys.down,
    name: '20261117_111456_mcp_keys',
  },
  {
    up: migration_20261118_015443_hero_bunny_video.up,
    down: migration_20261118_015443_hero_bunny_video.down,
    name: '20261118_015443_hero_bunny_video',
  },
  {
    up: migration_20261118_020923_media_auto_alt.up,
    down: migration_20261118_020923_media_auto_alt.down,
    name: '20261118_020923_media_auto_alt',
  },
  {
    up: migration_20261118_021736_drop_sort_order.up,
    down: migration_20261118_021736_drop_sort_order.down,
    name: '20261118_021736_drop_sort_order',
  },
  {
    up: migration_20261118_024244_two_factor.up,
    down: migration_20261118_024244_two_factor.down,
    name: '20261118_024244_two_factor',
  },
  {
    up: migration_20261118_144205_schoolbox_setup_spots.up,
    down: migration_20261118_144205_schoolbox_setup_spots.down,
    name: '20261118_144205_schoolbox_setup_spots',
  },
  {
    up: migration_20261118_160316_mcp_upload_photo.up,
    down: migration_20261118_160316_mcp_upload_photo.down,
    name: '20261118_160316_mcp_upload_photo',
  },
  {
    up: migration_20261118_173406_mcp_preview_link.up,
    down: migration_20261118_173406_mcp_preview_link.down,
    name: '20261118_173406_mcp_preview_link',
  },
  {
    up: migration_20261119_143833_heading_one_box.up,
    down: migration_20261119_143833_heading_one_box.down,
    name: '20261119_143833_heading_one_box',
  },
  {
    up: migration_20261119_150651_card_grid_review.up,
    down: migration_20261119_150651_card_grid_review.down,
    name: '20261119_150651_card_grid_review',
  },
  {
    up: migration_20261119_155243_links_videos_library.up,
    down: migration_20261119_155243_links_videos_library.down,
    name: '20261119_155243_links_videos_library',
  },
  {
    up: migration_20261119_170557_split_gallery_layout.up,
    down: migration_20261119_170557_split_gallery_layout.down,
    name: '20261119_170557_split_gallery_layout',
  },
  {
    up: migration_20261119_173616_announcement_popups.up,
    down: migration_20261119_173616_announcement_popups.down,
    name: '20261119_173616_announcement_popups',
  },
  {
    up: migration_20261119_182905_rich_descriptions_staff_bio.up,
    down: migration_20261119_182905_rich_descriptions_staff_bio.down,
    name: '20261119_182905_rich_descriptions_staff_bio',
  },
  {
    up: migration_20261119_184651_programs_are_pages.up,
    down: migration_20261119_184651_programs_are_pages.down,
    name: '20261119_184651_programs_are_pages',
  },
  {
    up: migration_20261120_184144_tabs_merge.up,
    down: migration_20261120_184144_tabs_merge.down,
    name: '20261120_184144_tabs_merge',
  },
  {
    up: migration_20261120_195000_drop_old_programs.up,
    down: migration_20261120_195000_drop_old_programs.down,
    name: '20261120_195000_drop_old_programs',
  },
  {
    up: migration_20261120_195659_announcement_status_tracking.up,
    down: migration_20261120_195659_announcement_status_tracking.down,
    name: '20261120_195659_announcement_status_tracking',
  },
  {
    up: migration_20261124_110930_design_fidelity.up,
    down: migration_20261124_110930_design_fidelity.down,
    name: '20261124_110930_design_fidelity',
  },
  {
    up: migration_20261124_165737_design_match_elements.up,
    down: migration_20261124_165737_design_match_elements.down,
    name: '20261124_165737_design_match_elements',
  },
  {
    up: migration_20261203_192646_mcp_create_site_upload_docs.up,
    down: migration_20261203_192646_mcp_create_site_upload_docs.down,
    name: '20261203_192646_mcp_create_site_upload_docs',
  },
  {
    up: migration_20261218_190022_spotlight_stage_screen.up,
    down: migration_20261218_190022_spotlight_stage_screen.down,
    name: '20261218_190022_spotlight_stage_screen',
  },
  {
    up: migration_20261218_191514_spotlight_chrome_options.up,
    down: migration_20261218_191514_spotlight_chrome_options.down,
    name: '20261218_191514_spotlight_chrome_options',
  },
  {
    up: migration_20261223_153543_mcp_publish_tool.up,
    down: migration_20261223_153543_mcp_publish_tool.down,
    name: '20261223_153543_mcp_publish_tool',
  },
  {
    up: migration_20261223_175757_parent_resources.up,
    down: migration_20261223_175757_parent_resources.down,
    name: '20261223_175757_parent_resources',
  },
  {
    up: migration_20261223_184500_mcp_preview_image.up,
    down: migration_20261223_184500_mcp_preview_image.down,
    name: '20261223_184500_mcp_preview_image',
  },
  {
    up: migration_20261223_190447_icons_lock_shield.up,
    down: migration_20261223_190447_icons_lock_shield.down,
    name: '20261223_190447_icons_lock_shield',
  },
  {
    up: migration_20261223_201739_slab_fonts.up,
    down: migration_20261223_201739_slab_fonts.down,
    name: '20261223_201739_slab_fonts',
  },
  {
    up: migration_20261229_013716_app_connection.up,
    down: migration_20261229_013716_app_connection.down,
    name: '20261229_013716_app_connection',
  },
  {
    up: migration_20261229_054828_school_app_code_alerts.up,
    down: migration_20261229_054828_school_app_code_alerts.down,
    name: '20261229_054828_school_app_code_alerts',
  },
  {
    up: migration_20261229_120913_alerts_from_banner_connect.up,
    down: migration_20261229_120913_alerts_from_banner_connect.down,
    name: '20261229_120913_alerts_from_banner_connect',
  },
  {
    up: migration_20261230_170949_banner_connect_forms.up,
    down: migration_20261230_170949_banner_connect_forms.down,
    name: '20261230_170949_banner_connect_forms',
  },
  {
    up: migration_20261230_213230_staff_grades.up,
    down: migration_20261230_213230_staff_grades.down,
    name: '20261230_213230_staff_grades',
  },
  {
    up: migration_20261231_005819_event_no_school.up,
    down: migration_20261231_005819_event_no_school.down,
    name: '20261231_005819_event_no_school',
  },
  {
    up: migration_20261231_035900_tuition_packets.up,
    down: migration_20261231_035900_tuition_packets.down,
    name: '20261231_035900_tuition_packets',
  },
  {
    up: migration_20261231_042406_timeline.up,
    down: migration_20261231_042406_timeline.down,
    name: '20261231_042406_timeline',
  },
  {
    up: migration_20261231_204142_school_review.up,
    down: migration_20261231_204142_school_review.down,
    name: '20261231_204142_school_review'
  },
];
