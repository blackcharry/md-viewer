// MDViewer - Tauri 主入口

// 预编译引入
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            commands::read_file,
            commands::write_file,
            commands::save_recent_file,
            commands::get_recent_files,
            commands::get_file_info,
        ])
        .run(tauri::generate_context!())
        .expect("启动 MDViewer 失败");
}
