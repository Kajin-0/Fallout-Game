"""Crossfade pre-existing poses in local joint space before rendering."""


def blend_guard(scene, base):
    scene.frame_set(base + 35)
    standby = [(joint, joint.location.copy(), joint.rotation_quaternion.copy())
               for joint in scene.objects if joint.type == 'EMPTY']
    for phase in range(10):
        # Smoothstep over the first and last 200 ms at 15 fps. Preserve the
        # authored wind-up, contact and follow-through in the center.
        t = min(phase, 9-phase) / 3
        if t >= 1:
            continue
        strength = t*t*(3-2*t)
        frame = base + 9 + phase
        scene.frame_set(frame)
        for joint, location, orientation in standby:
            joint.location = location.lerp(joint.location, strength)
            joint.rotation_quaternion = orientation.slerp(joint.rotation_quaternion, strength)
            joint.keyframe_insert(data_path='location', frame=frame)
            joint.keyframe_insert(data_path='rotation_quaternion', frame=frame)
        # Local rotations follow arcs. Restore floor contact after blending,
        # without shortening a leg or scaling the armor.
        if not strength:
            continue
        scene.frame_set(frame)
        floor = min((ob.matrix_world @ v.co).z for ob in scene.objects
                    if ob.type == 'MESH' and not ob.hide_render
                    and ob.parent.name.startswith('boot') for v in ob.data.vertices)
        hip = scene.objects['pelvis']
        hip.location.z -= floor
        hip.keyframe_insert(data_path='location', frame=frame)
