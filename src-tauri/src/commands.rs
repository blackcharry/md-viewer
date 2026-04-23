// Tauri 命令模块

use std::fs;
use tauri::command;

#[command]
pub fn read_file(path: String) -> Result<String, String> {
    fs::read_to_string(&path)
        .map_err(|e| format!("读取文件失败: {}", e))
}

#[command]
pub fn write_file(path: String, content: String) -> Result<(), String> {
    fs::write(&path, content)
        .map_err(|e| format!("写入文件失败: {}", e))
}

#[command]
pub fn save_recent_file(path: String) -> Result<(), String> {
    // 获取应用数据目录
    let app_data = dirs_next::data_dir()
        .ok_or("无法获取应用数据目录")?
        .join("MDViewer");

    // 创建目录
    fs::create_dir_all(&app_data)
        .map_err(|e| format!("创建目录失败: {}", e))?;

    // 读取现有记录
    let recent_file = app_data.join("recent.txt");
    let mut paths: Vec<String> = Vec::new();

    if recent_file.exists() {
        if let Ok(content) = fs::read_to_string(&recent_file) {
            paths = content
                .lines()
                .filter(|p| p != &path)
                .take(9)
                .map(String::from)
                .collect();
        }
    }

    // 添加新路径到开头
    paths.insert(0, path);

    // 写入更新后的记录
    let content = paths.join("\n");
    fs::write(&recent_file, content)
        .map_err(|e| format!("保存最近文件失败: {}", e))
}

#[command]
pub fn get_recent_files() -> Result<Vec<String>, String> {
    let app_data = dirs_next::data_dir()
        .ok_or("无法获取应用数据目录")?
        .join("MDViewer");

    let recent_file = app_data.join("recent.txt");

    if !recent_file.exists() {
        return Ok(Vec::new());
    }

    let content = fs::read_to_string(&recent_file)
        .map_err(|e| format!("读取最近文件失败: {}", e))?;

    let paths: Vec<String> = content
        .lines()
        .take(10)
        .map(String::from)
        .collect();

    Ok(paths)
}

#[command]
pub fn get_file_info(path: String) -> Result<FileInfo, String> {
    let metadata = fs::metadata(&path)
        .map_err(|e| format!("获取文件信息失败: {}", e))?;

    Ok(FileInfo {
        path: path,
        size: metadata.len(),
        is_dir: metadata.is_dir(),
    })
}

#[derive(serde::Serialize)]
pub struct FileInfo {
    pub path: String,
    pub size: u64,
    pub is_dir: bool,
}
