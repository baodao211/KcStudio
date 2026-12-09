use serde::{Deserialize, Serialize};
use std::{
    fs,
    path::{Path, PathBuf},
    sync::mpsc,
};
use tauri::AppHandle;
use tauri_plugin_dialog::{DialogExt, FilePath};

#[derive(Serialize, Deserialize)]
pub struct ProjectFile {
    pub version: u32,
    pub code: String,
    pub workspace: Option<serde_json::Value>,
}

#[derive(Serialize)]
pub struct OpenedSketch {
    pub path: String,
    pub code: String,
}

#[derive(Serialize)]
pub struct OpenedProject {
    pub path: String,
    pub project: ProjectFile,
}

fn selected_path(path: Option<FilePath>) -> Result<Option<PathBuf>, String> {
    path.map(|path| {
        path.into_path()
            .map_err(|_| "The selected file path is not available.".to_owned())
    })
    .transpose()
}

fn ensure_extension(path: impl AsRef<Path>, extension: &str) -> Result<PathBuf, String> {
    let path = path.as_ref();
    if path
        .extension()
        .and_then(|value| value.to_str())
        .is_some_and(|value| value.eq_ignore_ascii_case(extension))
    {
        Ok(path.to_path_buf())
    } else {
        Err(format!("Choose a .{extension} file."))
    }
}

fn parse_project(contents: &str) -> Result<ProjectFile, String> {
    let project: ProjectFile = serde_json::from_str(contents)
        .map_err(|_| "This project file is invalid. Choose a valid .kcproj file.".to_owned())?;
    if project.version != 1 {
        return Err("This project version is not supported.".to_owned());
    }
    Ok(project)
}

fn save_path(
    path: Option<String>,
    extension: &str,
    receiver: mpsc::Receiver<Option<FilePath>>,
) -> Result<Option<PathBuf>, String> {
    let path = match path {
        Some(path) => Some(PathBuf::from(path)),
        None => selected_path(
            receiver
                .recv()
                .map_err(|_| "The save dialog closed unexpectedly.".to_owned())?,
        )?,
    };
    path.map(|path| {
        let path = if path.extension().is_none() {
            path.with_extension(extension)
        } else {
            path
        };
        ensure_extension(path, extension)
    })
    .transpose()
}

#[tauri::command]
pub async fn open_sketch(app: AppHandle) -> Result<Option<OpenedSketch>, String> {
    let (sender, receiver) = mpsc::channel();
    app.dialog()
        .file()
        .add_filter("Arduino sketch", &["ino"])
        .pick_file(move |path| {
            let _ = sender.send(path);
        });
    let Some(path) = selected_path(
        receiver
            .recv()
            .map_err(|_| "The open dialog closed unexpectedly.".to_owned())?,
    )?
    else {
        return Ok(None);
    };
    let path = ensure_extension(path, "ino")?;
    let code = fs::read_to_string(&path).map_err(|_| {
        "Could not read this sketch. Check that the file exists and is accessible.".to_owned()
    })?;
    Ok(Some(OpenedSketch {
        path: path.to_string_lossy().into_owned(),
        code,
    }))
}

#[tauri::command]
pub async fn save_sketch(
    app: AppHandle,
    path: Option<String>,
    code: String,
) -> Result<String, String> {
    let (sender, receiver) = mpsc::channel();
    if path.is_none() {
        app.dialog()
            .file()
            .add_filter("Arduino sketch", &["ino"])
            .save_file(move |path| {
                let _ = sender.send(path);
            });
    }
    let Some(path) = save_path(path, "ino", receiver)? else {
        return Err("Save cancelled.".to_owned());
    };
    fs::write(&path, code)
        .map_err(|_| "Could not save this sketch. Check that the folder is writable.".to_owned())?;
    Ok(path.to_string_lossy().into_owned())
}

#[tauri::command]
pub async fn open_project(app: AppHandle) -> Result<Option<OpenedProject>, String> {
    let (sender, receiver) = mpsc::channel();
    app.dialog()
        .file()
        .add_filter("KcStudio project", &["kcproj"])
        .pick_file(move |path| {
            let _ = sender.send(path);
        });
    let Some(path) = selected_path(
        receiver
            .recv()
            .map_err(|_| "The open dialog closed unexpectedly.".to_owned())?,
    )?
    else {
        return Ok(None);
    };
    let path = ensure_extension(path, "kcproj")?;
    let contents = fs::read_to_string(&path).map_err(|_| {
        "Could not read this project. Check that the file exists and is accessible.".to_owned()
    })?;
    let project = parse_project(&contents)?;
    Ok(Some(OpenedProject {
        path: path.to_string_lossy().into_owned(),
        project,
    }))
}

#[tauri::command]
pub async fn save_project(
    app: AppHandle,
    path: Option<String>,
    project: ProjectFile,
) -> Result<String, String> {
    if project.version != 1 {
        return Err("This project version is not supported.".to_owned());
    }
    let (sender, receiver) = mpsc::channel();
    if path.is_none() {
        app.dialog()
            .file()
            .add_filter("KcStudio project", &["kcproj"])
            .save_file(move |path| {
                let _ = sender.send(path);
            });
    }
    let Some(path) = save_path(path, "kcproj", receiver)? else {
        return Err("Save cancelled.".to_owned());
    };
    let contents = serde_json::to_string_pretty(&project)
        .map_err(|_| "Could not prepare this project for saving.".to_owned())?;
    fs::write(&path, contents).map_err(|_| {
        "Could not save this project. Check that the folder is writable.".to_owned()
    })?;
    Ok(path.to_string_lossy().into_owned())
}

#[cfg(test)]
mod tests {
    use super::{ensure_extension, parse_project};

    #[test]
    fn accepts_case_insensitive_sketch_extension() {
        assert!(ensure_extension("robot.INO", "ino").is_ok());
    }

    #[test]
    fn rejects_the_wrong_project_extension() {
        assert!(ensure_extension("robot.ino", "kcproj").is_err());
    }

    #[test]
    fn rejects_malformed_project_json_with_a_friendly_error() {
        assert_eq!(
            parse_project("{").err().as_deref(),
            Some("This project file is invalid. Choose a valid .kcproj file.")
        );
    }

    #[test]
    fn rejects_unsupported_project_versions() {
        assert_eq!(
            parse_project(r#"{"version":2,"code":"","workspace":null}"#)
                .err()
                .as_deref(),
            Some("This project version is not supported.")
        );
    }

    #[test]
    fn accepts_a_project_with_optional_workspace_state() {
        assert!(
            parse_project(r#"{"version":1,"code":"void setup() {}","workspace":null}"#).is_ok()
        );
    }
}
